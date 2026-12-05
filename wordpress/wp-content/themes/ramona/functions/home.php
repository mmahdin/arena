<?php

/**
 * Homepage redesign helpers.
 *
 * The redesigned header, footer and sections only apply to the front page.
 * Every other template keeps using the legacy header/footer and styles.css.
 */

/**
 * True when the redesigned homepage is being rendered.
 */
function ramona_is_home()
{
    return is_front_page();
}

/**
 * Absolute URL of a file inside the theme's assets directory.
 */
function ramona_asset($path)
{
    return esc_url(get_template_directory_uri() . '/assets/' . ltrim($path, '/'));
}

/**
 * Canonical service/page URLs used across the homepage.
 */
function ramona_home_links()
{
    return array(
        'support'   => 'https://my.ramonafamily.ir/',
        'adoption'  => home_url('/services/facilitating-adoption-process/'),
        'hosting'   => home_url('/services/hosting-plan-process/'),
        'consult'   => home_url('/services/online-adoption-consultation/'),
        'articles'  => home_url('/category/articles'),
    );
}

/**
 * Body class so homepage-only overrides (admin bar etc.) can be scoped.
 */
function ramona_home_body_class($classes)
{
    if (ramona_is_home()) {
        $classes[] = 'ramona-home';
    }
    return $classes;
}
add_filter('body_class', 'ramona_home_body_class');

/**
 * Homepage loads its own self-contained stylesheet and a tiny vanilla script.
 * The legacy stylesheet, Flickity slider and legacy script are skipped here
 * (they are still loaded on every other template).
 */
function ramona_home_assets()
{
    if (!ramona_is_home()) {
        return;
    }

    wp_dequeue_style('style');
    wp_dequeue_style('flickity-style');
    wp_dequeue_script('flickity-scripts');
    wp_dequeue_script('custom-scripts');

    wp_enqueue_style('ramona-home', get_template_directory_uri() . '/assets/styles/home.css', array(), (string) filemtime(get_template_directory() . '/assets/styles/home.css'));
    wp_enqueue_script('ramona-home', get_template_directory_uri() . '/assets/scripts/home.js', array(), (string) filemtime(get_template_directory() . '/assets/scripts/home.js'), array('strategy' => 'defer', 'in_footer' => true));
}
add_action('wp_enqueue_scripts', 'ramona_home_assets', 1000);

/**
 * Inline SVG icons (24x24, stroke based, inherit currentColor).
 */
function ramona_icon($name, $size = 24)
{
    $icons = array(
        'arrow'     => '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
        'check'     => '<path d="m5 12.5 4.5 4.5L19 7"/>',
        'menu'      => '<path d="M4 7h16M4 12h16M4 17h16"/>',
        'close'     => '<path d="M6 6l12 12M18 6 6 18"/>',
        'search'    => '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>',
        'phone'     => '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
        'mail'      => '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
        'pin'       => '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
        'instagram' => '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.8"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/>',
        'linkedin'  => '<path d="M6.5 9.5v8M6.5 6.3v.1M10.5 17.5v-8M10.5 12.8c0-2 1.3-3.3 3.1-3.3s2.9 1.2 2.9 3.3v4.7"/><rect x="3.5" y="3.5" width="17" height="17" rx="4"/>',
        'clinic'    => '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
        'culture'   => '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19.5c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5"/><circle cx="17" cy="9.5" r="2.3"/><path d="M17 14c2.4 0 4.2 1.9 4.2 4.2"/>',
        'school'    => '<path d="m2.5 9.5 9.5-4.5 9.5 4.5-9.5 4.5z"/><path d="M6 11.7v4.3c0 1.4 2.7 2.8 6 2.8s6-1.4 6-2.8v-4.3"/><path d="M21.5 9.5v5.5"/>',
        'hospital'  => '<path d="M4.5 20.5V6.5a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v14"/><path d="M2.5 20.5h19"/><path d="M12 9v6M9 12h6"/>',
    );

    if (!isset($icons[$name])) {
        return '';
    }

    return sprintf(
        '<svg class="rh-icon rh-icon--%1$s" width="%2$d" height="%2$d" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">%3$s</svg>',
        esc_attr($name),
        (int) $size,
        $icons[$name]
    );
}

/**
 * Section heading (eyebrow + h2), shared by every homepage section.
 */
function ramona_section_head($title, $eyebrow = '', $id = '')
{
    echo '<header class="rh-head">';
    if ($eyebrow !== '') {
        echo '<p class="rh-eyebrow">' . esc_html($eyebrow) . '</p>';
    }
    printf('<h2 class="rh-h2"%s>%s</h2>', $id !== '' ? ' id="' . esc_attr($id) . '"' : '', esc_html($title));
    echo '</header>';
}
