<?php
add_filter('should_load_separate_core_block_assets', '__return_false');
function site_scripts()
{
    // wp_deregister_script('wp-mediaelement');
    // wp_deregister_style('wp-mediaelement');
    // wp_deregister_script('wp-embed');

    wp_dequeue_script('jquery');
    wp_dequeue_script('jquery-core');
    wp_dequeue_script('jquery-migrate');
    wp_enqueue_script('jquery', false, array(), false, true);
    wp_enqueue_script('jquery-core', false, array(), false, true);
    wp_enqueue_script('jquery-migrate', false, array(), false, true);

    wp_enqueue_style('flickity-style', get_template_directory_uri() . '/assets/styles/flickity.min.css', array(), '1.0.0', 'all');
    wp_enqueue_style('style', get_template_directory_uri() . '/assets/styles/styles.css', array(), '6.8.7', 'all');

    if (is_singular() and comments_open() and (get_option('thread_comments') == 1)) {
        wp_enqueue_script('comment-reply');
    }
    wp_enqueue_script('flickity-scripts', get_template_directory_uri() . '/assets/scripts/flickity.min.js', array('jquery'), '1.0.0', true);
    wp_enqueue_script('custom-scripts', get_template_directory_uri() . '/assets/scripts/scripts.js', array('jquery'), '1.2.4', true);
    if (has_post_format('audio') and is_singular()) {
        wp_enqueue_script('custom-player', get_template_directory_uri() . '/assets/scripts/player.js', array('jquery'), '1.2.4', true);
    }
    wp_localize_script('custom-scripts', 'my_ajax_object', array('ajax_url' => admin_url('admin-ajax.php')));
}
add_action('wp_enqueue_scripts', 'site_scripts', 999);

function ramona_exclude_theme_styles_from_autoptimize($excluded_styles)
{
    $excluded_styles = trim((string) $excluded_styles);
    $theme_styles_path = 'wp-content/themes/ramona/assets/styles/';

    return $excluded_styles === ''
        ? $theme_styles_path
        : $excluded_styles . ', ' . $theme_styles_path;
}
add_filter('autoptimize_filter_css_exclude', 'ramona_exclude_theme_styles_from_autoptimize');

function my_admin_theme_style()
{
    wp_enqueue_style('my-admin-css', get_template_directory_uri() . '/assets/styles/admin.css');
    wp_enqueue_script('admin-custom-js', get_template_directory_uri() . '/assets/scripts/admin.js', array(), '1.0');
    wp_localize_script('admin-custom-js', 'my_ajax_object', array('ajax_url' => admin_url('admin-ajax.php')));
}
add_action('admin_enqueue_scripts', 'my_admin_theme_style');
