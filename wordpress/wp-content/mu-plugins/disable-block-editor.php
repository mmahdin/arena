<?php
/**
 * Plugin Name: Ramona Classic Editor
 * Description: Disables the WordPress block editor for all post types.
 */

defined('ABSPATH') || exit;

add_filter('use_block_editor_for_post', '__return_false');
add_filter('use_block_editor_for_post_type', '__return_false');
