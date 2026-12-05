<?php
// Menu.
function ramona_register_nav_menus()
{
    register_nav_menus(
        array(
            'primary' => __('منوی هدر', 'ramona'),
            'footer_services' => __('منوی فوتر سرویس ها', 'ramona'),
            'footer_duties' => __('منوی فوتر خدمات', 'ramona'),
            'footer_info' => __('منوی فوتر اطلاعات', 'ramona')
        )
    );
}
add_action('after_setup_theme', 'ramona_register_nav_menus');
