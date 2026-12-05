<!doctype html>
<html class="no-js" <?php language_attributes(); ?>>

<head>
    <meta charset="utf-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="google-site-verification" content="4cYX4n_CkLjOHbopj82qNr3mzQKgPCxSGCQdXkIS89I" />
    <!-- preloading fonts -->
    <?php if (ramona_is_home()) : ?>
        <link rel="preload" href="<?php echo ramona_asset('fonts/Alibaba-Regular.woff2'); ?>" as="font" type="font/woff2" crossorigin="anonymous">
        <link rel="preload" href="<?php echo ramona_asset('fonts/Alibaba-Bold.woff2'); ?>" as="font" type="font/woff2" crossorigin="anonymous">
    <?php else : ?>
    <link rel="preload" href="<?php echo esc_url(get_template_directory_uri() . '/assets/fonts/Alibaba-Black.woff2'); ?>" as="font" type="font/woff2" crossorigin="anonymous">
    <link rel="preload" href="<?php echo esc_url(get_template_directory_uri() . '/assets/fonts/Alibaba-Bold.woff2'); ?>" as="font" type="font/woff2" crossorigin="anonymous">
    <link rel="preload" href="<?php echo esc_url(get_template_directory_uri() . '/assets/fonts/Alibaba-Light.woff2'); ?>" as="font" type="font/woff2" crossorigin="anonymous">
    <link rel="preload" href="<?php echo esc_url(get_template_directory_uri() . '/assets/fonts/Alibaba-Regular.woff2'); ?>" as="font" type="font/woff2" crossorigin="anonymous">
    <?php endif; ?>
    <?php wp_head(); ?>
</head>

<body <?php body_class(); ?>>
    <?php wp_body_open(); ?>
    <div class="wrapper">
        <?php
        /*
            header: we have 3 items in header
            1.desktop header
            2.mobile header
            3.side menu: this is just in mobile
        */
        ?>
        <?php if (ramona_is_home()) : ?>
            <?php get_template_part('inc/home/header'); ?>
        <?php else : ?>
        <header id="header">
            <!-- desktop header -->
            <div class="header-wrapper pad-t-15 pad-b-15 mobile-hide tablet-hide">
                <!-- logo section -->
                <section class="logo flex-0">
                    <a class="flex" href="<?php echo home_url('/'); ?>">
                        <img width="140" height="70" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/logo.png'); ?>" alt="ramona logo">
                    </a>
                </section>
                <!-- navigation section -->
                <section class="header-navigation flex-1">
                    <nav class="primary-navigation hidden-xs">
                        <?php wp_nav_menu(array('theme_location' => 'primary', 'menu_class' => 'nav-menu-list', 'container' => '')); ?>
                    </nav>
                </section>
                <!-- buttons section -->
                <section class="header-buttons flex justify-end">
                    <!-- <div class="margin-l-16 login-signup-button">
                        <a class="button items-center" href="https://panel.ramonafamily.ir" target="_blank">
                            <img height="24" src="<?php //echo esc_url(get_template_directory_uri() . '/assets/images/icons/profile.svg');
                                                    ?>" alt="user icon">
                            <span class="margin-r-5">ورود/ثبت‌نام</span>
                        </a>
                    </div> -->
                    <div class="quick-support-button">
                        <a class="button button-primary font-w-700" href="https://my.ramonafamily.ir/" target="_blank">
                            <span>حمایت می‌کنم</span>
                        </a>
                    </div>
                    <!-- <div class="user-info relative margin-r-16">
                        <div class="user-info-inner flex items-center">
                            <img height="24" src="<?php //echo esc_url(get_template_directory_uri() . '/assets/images/icons/profile.svg');
                                                    ?>" alt="user icon">
                            <span class="user-info-text"></span>
                        </div>
                        <div class="user-info-access">
                            <span class="logout-user display-block">خروج</span>
                        </div>
                    </div> -->
                </section>
            </div>
            <!-- mobile header -->
            <div class="mobile-header hide mobile-show tablet-show pad-t-20 pad-b-20">
                <div class="mobile-header-wrapper flex space-between items-center">
                    <!-- hamburger section -->
                    <section class="mobile-header-menu flex">
                        <img height="20" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/hamburger.svg'); ?>" alt="hamburger icon">
                    </section>
                    <!-- logo section -->
                    <section class="mobile-header-logo">
                        <a class="flex" href="<?php echo home_url('/'); ?>">
                            <img class="display-block" height="61" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/logo-without-text.png'); ?>" alt="logo image">
                        </a>
                    </section>
                    <!-- button section -->
                    <section class="mobile-header-button flex">
                        <a class="button button-primary" href="https://my.ramonafamily.ir/" target="_blank">
                            <span>حمایت می‌کنم</span>
                        </a>
                    </section>
                </div>
            </div>
            <!-- side menu just in mobile -->
            <div class="side-menu hide mobile-show tablet-show">
                <div class="side-menu-inner">
                    <!-- action section -->
                    <section class="side-menu-actions flex items-center margin-b-24">
                        <div class="flex-1 align-center">
                            <span>دسته بندی</span>
                        </div>
                        <div class="side-menu-dismiss flex flex-0">
                            <img height="16" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/dismiss.svg'); ?>" alt="dismiss icon">
                        </div>
                    </section>
                    <!-- search section -->
                    <section class="side-menu-search margin-b-24">
                        <form action="<?php echo home_url() ?>">
                            <div class="menu-search-input relative">
                                <input type="text" name="s" id="header-search-input" autocomplete="off" placeholder="جستجو">
                                <span>
                                    <img height="20" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/search.svg'); ?>" alt="search icon">
                                </span>
                            </div>
                        </form>
                    </section>
                    <!-- navigation section -->
                    <section class="flex-1">
                        <nav class="side-menu-navigation">
                            <?php wp_nav_menu(array('theme_location' => 'primary', 'menu_class' => 'nav-menu-list', 'container' => '')); ?>
                        </nav>
                    </section>
                    <!-- button section -->
                    <!-- <section class="side-menu-button">
                        <a class="button button-link justify-center items-center" href="https://ramonafamily.ir" target="_blank">
                            <img height="24" src="<?php //echo esc_url(get_template_directory_uri() . '/assets/images/icons/profile-blue.svg'); 
                                                    ?>" alt="user icon">
                            <span>ورود/ثبت نام</span>
                        </a>
                    </section> -->
                </div>
            </div>
        </header>
        <?php endif; ?>
