<?php

declare(strict_types=1);

function fail(string $message): never
{
    fwrite(STDERR, $message . PHP_EOL);
    exit(1);
}

$themeDirectory = $argv[1] ?? '';
$themeDirectory = realpath($themeDirectory) ?: '';

if ($themeDirectory === '' || ! is_dir($themeDirectory)) {
    fail('Usage: php hash-theme-assets.php /path/to/theme');
}

const MINIMUM_IMAGE_SIZE = 8192;
const WEBP_QUALITY = 82;
const AVIF_QUALITY = 60;
const AVIF_SPEED = 6;

function createOptimizedImageVariants(string $imageDirectory): int
{
    if (! is_dir($imageDirectory)) {
        return 0;
    }

    if (! function_exists('imagewebp') || ! function_exists('imageavif')) {
        fail('PHP GD must support WebP and AVIF image encoding.');
    }

    $generatedVariantCount = 0;
    $iterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($imageDirectory, FilesystemIterator::SKIP_DOTS)
    );

    foreach ($iterator as $file) {
        if (! $file->isFile()) {
            continue;
        }

        $extension = strtolower($file->getExtension());
        if (! in_array($extension, ['jpeg', 'jpg', 'png'], true) || $file->getSize() < MINIMUM_IMAGE_SIZE) {
            continue;
        }

        $originalName = $file->getFilename();
        if (preg_match('/\.[a-f0-9]{12}\.[^.]+$/', $originalName) === 1) {
            continue;
        }

        $contents = file_get_contents($file->getPathname());
        if ($contents === false) {
            fail('Unable to read image: ' . $file->getPathname());
        }

        $image = imagecreatefromstring($contents);
        if ($image === false) {
            fail('Unable to decode image: ' . $file->getPathname());
        }

        if (! imageistruecolor($image) && ! imagepalettetotruecolor($image)) {
            imagedestroy($image);
            fail('Unable to convert palette image to true color: ' . $file->getPathname());
        }

        imagealphablending($image, false);
        imagesavealpha($image, true);

        $sourceHash = substr(hash('sha256', $contents), 0, 12);
        $baseName = substr($originalName, 0, -strlen($extension) - 1);
        $targetBase = $file->getPath() . '/' . $baseName . '.' . $sourceHash;
        $variants = [
            'webp' => static fn (string $path): bool => imagewebp($image, $path, WEBP_QUALITY),
            'avif' => static fn (string $path): bool => imageavif($image, $path, AVIF_QUALITY, AVIF_SPEED),
        ];

        foreach ($variants as $variantExtension => $encode) {
            $targetPath = $targetBase . '.' . $variantExtension;

            if (file_exists($targetPath)) {
                imagedestroy($image);
                fail('Optimized image already exists: ' . $targetPath);
            }

            if (! $encode($targetPath)) {
                imagedestroy($image);
                fail('Unable to encode image: ' . $targetPath);
            }

            clearstatcache(true, $targetPath);
            if (filesize($targetPath) >= $file->getSize()) {
                unlink($targetPath);
                continue;
            }

            $generatedVariantCount++;
        }

        imagedestroy($image);
    }

    return $generatedVariantCount;
}

$textExtensions = ['css', 'html', 'js', 'json', 'php'];
$phases = [
    [
        'directories' => ['assets/images', 'assets/fonts'],
        'extensions' => ['avif', 'eot', 'gif', 'ico', 'jpeg', 'jpg', 'otf', 'png', 'svg', 'ttf', 'webp', 'woff', 'woff2'],
    ],
    [
        'directories' => ['assets/styles', 'assets/scripts'],
        'extensions' => ['css', 'js'],
    ],
];

$generatedVariantCount = createOptimizedImageVariants($themeDirectory . '/assets/images');
$hashedFileCount = 0;

foreach ($phases as $phase) {
    $renames = [];
    $replacements = [];

    foreach ($phase['directories'] as $relativeDirectory) {
        $assetDirectory = $themeDirectory . '/' . $relativeDirectory;

        if (! is_dir($assetDirectory)) {
            continue;
        }

        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($assetDirectory, FilesystemIterator::SKIP_DOTS)
        );

        foreach ($iterator as $file) {
            if (! $file->isFile()) {
                continue;
            }

            $extension = strtolower($file->getExtension());
            if (! in_array($extension, $phase['extensions'], true)) {
                continue;
            }

            $originalName = $file->getFilename();
            if (preg_match('/\.[a-f0-9]{12}\.[^.]+$/', $originalName) === 1) {
                continue;
            }

            if (isset($replacements[$originalName])) {
                fail('Duplicate asset filename cannot be hashed safely: ' . $originalName);
            }

            $hash = substr(hash_file('sha256', $file->getPathname()), 0, 12);
            $baseName = substr($originalName, 0, -strlen($extension) - 1);
            $hashedName = $baseName . '.' . $hash . '.' . $extension;
            $hashedPath = $file->getPath() . '/' . $hashedName;

            if (file_exists($hashedPath)) {
                fail('Hashed asset already exists: ' . $hashedPath);
            }

            $replacements[$originalName] = $hashedName;
            $renames[$file->getPathname()] = $hashedPath;
        }
    }

    if ($renames === []) {
        continue;
    }

    $themeIterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($themeDirectory, FilesystemIterator::SKIP_DOTS)
    );

    foreach ($themeIterator as $file) {
        if (! $file->isFile() || ! in_array(strtolower($file->getExtension()), $textExtensions, true)) {
            continue;
        }

        $contents = file_get_contents($file->getPathname());
        if ($contents === false) {
            fail('Unable to read theme file: ' . $file->getPathname());
        }

        $updatedContents = strtr($contents, $replacements);
        if ($updatedContents !== $contents && file_put_contents($file->getPathname(), $updatedContents) === false) {
            fail('Unable to update theme file: ' . $file->getPathname());
        }
    }

    foreach ($renames as $originalPath => $hashedPath) {
        if (! rename($originalPath, $hashedPath)) {
            fail('Unable to rename asset: ' . $originalPath);
        }

        $hashedFileCount++;
    }
}

fwrite(
    STDOUT,
    sprintf(
        "Generated %d optimized image variants and hashed %d Ramona theme assets.\n",
        $generatedVariantCount,
        $hashedFileCount
    )
);
