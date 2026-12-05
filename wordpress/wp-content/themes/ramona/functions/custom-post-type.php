<?php
function workshops_register()
{
    $labels = array(
        'name' => _x('کارگاه', 'post type general name', 'goldio'),
        'singular_name' => _x('کارگاه', 'post type singular name', 'goldio'),
        'add_new' => _x('افزودن کارگاه', 'video item', 'goldio'),
        'add_new_item' => __('افزودن کارگاه', 'goldio'),
        'edit_item' => __('ویرایش کارگاه', 'goldio'),
    );
    $args = array(
        'labels' => $labels,
        'public' => true,
        'publicly_queryable' => true,
        'show_ui' => true,
        'query_var' => true,
        'rewrite' => true, // if set true it prevent to rewrite
        'capability_type' => 'post', //
        'hierarchical' => false, // if empty, 'name' is set to value of 'label', and 'singular_name' is set to value of 'name'.
        'supports' => array('title', 'thumbnail', 'editor', 'excerpt'), // Include [title,editor,author,thumbnail,excerpt,trackbacks,custom-fields,comments,revisions,post-formats] 
        'menu_position' => 4, // postition in admin panel menu]
        'menu_icon' => 'dashicons-groups', //icon of post type
        'has_archive' => true //Enables post type archives
    );
    register_post_type('workshops', $args);
}
add_action('init', 'workshops_register');


function appointments_register()
{
    $labels = array(
        'name' => _x('تعیین وقت', 'post type general name', 'goldio'),
        'singular_name' => _x('تعیین وقت', 'post type singular name', 'goldio'),
    );
    $args = array(
        'labels' => $labels,
        'public' => false,
        'publicly_queryable' => true,
        'show_ui' => true,
        'query_var' => true,
        'rewrite' => true, // if set true it prevent to rewrite
        'capability_type' => 'post', //
        'hierarchical' => false, // if empty, 'name' is set to value of 'label', and 'singular_name' is set to value of 'name'.
        'supports' => array('title', 'editor'), // Include [title,editor,author,thumbnail,excerpt,trackbacks,custom-fields,comments,revisions,post-formats] 
        'menu_position' => 4, // postition in admin panel menu]
        'menu_icon' => 'dashicons-clock', //icon of post type
        'has_archive' => true //Enables post type archives
    );
    register_post_type('appointments', $args);
}
add_action('init', 'appointments_register');

function contacts_register()
{
    $labels = array(
        'name' => _x('تماس با ما', 'post type general name', 'goldio'),
        'singular_name' => _x('تماس با ما', 'post type singular name', 'goldio'),
    );
    $args = array(
        'labels' => $labels,
        'public' => false,
        'publicly_queryable' => true,
        'show_ui' => true,
        'query_var' => true,
        'rewrite' => true, // if set true it prevent to rewrite
        'capability_type' => 'post', //
        'hierarchical' => false, // if empty, 'name' is set to value of 'label', and 'singular_name' is set to value of 'name'.
        'supports' => array('title', 'editor'), // Include [title,editor,author,thumbnail,excerpt,trackbacks,custom-fields,comments,revisions,post-formats] 
        'menu_position' => 4, // postition in admin panel menu]
        'menu_icon' => 'dashicons-phone', //icon of post type
        'has_archive' => true //Enables post type archives
    );
    register_post_type('contacts', $args);
}
add_action('init', 'contacts_register');
