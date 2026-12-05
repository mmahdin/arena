<?php
function getPostViews($postID)
{
    $count_key = 'views-count';
    $count = get_post_meta($postID, $count_key, true);
    if ($count == '') {
        delete_post_meta($postID, $count_key);
        add_post_meta($postID, $count_key, '0');
        return "0 بازدید";
    }
    return $count . ' بازدید';
}
function setPostViews($postID)
{
    if (is_admin()) return;
    $count_key = 'views-count';
    $count = get_post_meta($postID, $count_key, true);
    if ($count == '') {
        $count = 0;
        delete_post_meta($postID, $count_key);
        add_post_meta($postID, $count_key, '0');
    } else {
        $count++;
        update_post_meta($postID, $count_key, $count);
    }
}

// Add it to a column in Admin
add_filter('manage_posts_columns', 'posts_column_views');
add_action('manage_posts_custom_column', 'posts_custom_column_views', 5, 2);
function posts_column_views($defaults)
{
    $defaults['post_views'] = __('بازدید', 'ramona');
    return $defaults;
}
function posts_custom_column_views($column_name, $id)
{
    if ($column_name === 'post_views') {
        echo getPostViews(get_the_ID());
    }
}

add_filter('manage_edit-post_sortable_columns', 'add_views_sortable_column');
function add_views_sortable_column($sortable_columns)
{
    $sortable_columns['post_views'] = 'views-count';
    return $sortable_columns;
}
add_filter('pre_get_posts', 'add_column_views_request');
function add_column_views_request($object)
{
    if ($object->get('orderby') != 'views-count')
        return;
    $object->set('meta_key', 'views-count');
    $object->set('orderby', 'meta_value_num');
}
