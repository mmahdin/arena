<?php
// if (function_exists('add_image_size')) {
//     add_image_size('tiny', 86, 64, true);
//     add_image_size('medium-crop', 410, 276, true);
//     add_image_size('medium-wide', 600, 277, true);
// }
add_filter('jpeg_quality', function ($arg) {
    return 100;
});
add_filter('wp_editor_set_quality', function ($arg) {
    return 100;
});

function remove_max_srcset_image_width($max_width)
{
    return false;
}
add_filter('max_srcset_image_width', 'remove_max_srcset_image_width');
function wdo_disable_srcset($sources)
{
    return false;
}
add_filter('wp_calculate_image_srcset', 'wdo_disable_srcset');
