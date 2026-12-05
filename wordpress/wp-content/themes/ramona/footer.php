    <?php
    /*
        footer: in footer we have 2 main sections
        1.footer top contect
        2.footer bottom content
        ==> in the footer top content we have 3 sections
        1.top content about: logo, phone number, email and address
        2.top content menus: three menus
        3.top content social: social icons and enamad
        ==> in the footer bottom content we have just privacy text
    */
    ?>
    <?php if (ramona_is_home()) : ?>
        <?php get_template_part('inc/home/footer'); ?>
    <?php else : ?>
    <footer class="footer">
        <div class="footer-wrapper pad-t-50">
            <!-- footer top content -->
            <section class="footer-top-content flex flex-wrap">
                <!-- footer about -->
                <div class="colm footer-about">
                    <!-- about logo -->
                    <div class="footer-about-logo">
                        <a class="flex" href="<?php echo home_url('/'); ?>">
                            <img height="100" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/logo.png'); ?>" alt="ramona logo">
                        </a>
                    </div>
                    <!-- about phone muber, email and address -->
                    <div class="footer-about-list">
                        <ul>
                            <li>
                                <span>
                                    شماره تماس:
                                </span>
                                <span>
                                    <a dir="rtl" href="tel:+982149275777">
                                        ۰۲۱-۴۹۲۷۵۷۷۷
                                    </a>
                                </span>
                            </li>
                            <li>
                                <span>
                                    ایمیل:
                                </span>
                                <span>
                                    <a href="mailto:pr@ramonafamily.ir">pr@ramonafamily.ir</a>
                                </span>
                            </li>
                            <li>
                                <span>
                                    آدرس:
                                </span>
                                <span>
                                    تهران، میدان آزادی، اتوبان لشگری، کارخانه نوآوری آزادی
                                </span>
                            </li>
                        </ul>
                    </div>
                </div>
                <!-- footer menus -->
                <div class="colm footer-menus flex flex-wrap">
                    <!-- first menu -->
                    <div class="footer-menu colm">
                        <div class="footer-menu-title">
                            <span>خدمات</span>
                        </div>
                        <div class="footer-menu-navigation">
                            <?php wp_nav_menu(array('theme_location' => 'footer_services', 'menu_class' => 'footer-services-navigation', 'container' => '')); ?>
                        </div>
                    </div>
                    <!-- second menu -->
                    <div class="footer-menu colm">
                        <div class="footer-menu-title">
                            <span>کارگاه آموزشی</span>
                        </div>
                        <div class="footer-menu-navigation">
                            <?php wp_nav_menu(array('theme_location' => 'footer_duties', 'menu_class' => 'footer-duties-navigation', 'container' => '')); ?>
                        </div>
                    </div>
                    <!-- third menu -->
                    <!-- <div class="footer-menu colm">
                        <div class="footer-menu-title">
                            <span>اطلاعات تکمیلی</span>
                        </div>
                        <div class="footer-menu-navigation">
                            <?php //wp_nav_menu(array('theme_location' => 'footer_info', 'menu_class' => 'footer-info-navigation', 'container' => '')); 
                            ?>
                        </div>
                    </div> -->
                </div>
                <!-- footer social -->
                <div class="colm footer-social">
                    <div>
                        <!-- footer social icons -->
                        <div>
                            <div class="footer-social-text">
                                <span>همراه ما باشید!</span>
                            </div>
                            <div class="footer-social-list">
                                <ul>
                                    <li>
                                        <a href="https://www.instagram.com/ramonaafamily" target="_blank" rel="noopener noreferrer">
                                            <img height="24" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/instagram.svg'); ?>" alt="instagram logo">
                                        </a>
                                    </li>
                                    <li>
                                        <a href="http://#">
                                            <img height="24" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/whatsapp.svg'); ?>" alt="whatsapp logo">
                                        </a>
                                    </li>
                                    <li>
                                        <a href="http://#">
                                            <a href="http://#">
                                                <img height="24" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/telegram.svg'); ?>" alt="telegram logo">
                                            </a>
                                        </a>
                                    </li>
                                    <li>
                                        <a href="https://www.linkedin.com/company/ramona-family/" target="_blank" rel="noopener noreferrer">
                                            <img height="24" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/linkedin.svg'); ?>" alt="linkedin logo">
                                        </a>
                                    </li>
                                    <!-- <li>
                                        <a href="http://#">
                                            <a href="http://#">
                                                <img height="24" src="<?php //echo esc_url(get_template_directory_uri() . '/assets/images/icons/aparat.svg'); 
                                                                        ?>" alt="aparat logo">
                                            </a>
                                        </a>
                                    </li> -->
                                    <li>
                                        <a href="http://#">
                                            <a href="http://#">
                                                <img height="24" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/mail.svg'); ?>" alt="mail logo">
                                            </a>
                                        </a>
                                    </li>
                                    <!-- <li>
                                        <a href="http://#">
                                            <a href="http://#">
                                                <img height="24" src="<?php //echo esc_url(get_template_directory_uri() . '/assets/images/icons/facebook.svg'); 
                                                                        ?>" alt="facebook logo">
                                            </a>
                                        </a>
                                    </li>
                                    <li>
                                        <a href="http://#">
                                            <a href="http://#">
                                                <img height="24" src="<?php //echo esc_url(get_template_directory_uri() . '/assets/images/icons/twitter.svg'); 
                                                                        ?>" alt="twitter logo">
                                            </a>
                                        </a>
                                    </li>
                                    <li>
                                        <a href="http://#">
                                            <a href="http://#">
                                                <img height="24" src="<?php //echo esc_url(get_template_directory_uri() . '/assets/images/icons/youtube.svg'); 
                                                                        ?>" alt="youtube logo">
                                            </a>
                                        </a>
                                    </li> -->
                                </ul>
                            </div>
                        </div>
                        <!-- footer enamad -->
                        <div class="pad-t-10">
                            <a referrerpolicy="origin" target="_blank" href="https://trustseal.enamad.ir/?id=558168&Code=o0cGvSTXI3XafyfgGtZIMNlYvrvxKuE4">
                                <img referrerpolicy="origin" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/enamad.png'); ?>" alt="enamad logo" height="100" code='o0cGvSTXI3XafyfgGtZIMNlYvrvxKuE4'>
                            </a>
                        </div>
                    </div>
                </div>
            </section>
            <!-- footer bottom section -->
            <section class="footer-bottom-content align-center pad-t-50 pad-b-30">
                <p>کلیه حقوق این سایت برای موسسه رامونا، نگهبان عاقل محفوظ بوده و بازنشر محتوا با ذکر منبع بلامانع است</p>
            </section>
        </div>
    </footer>
    <?php endif; ?>
    </div> <!-- wrapper -->
    <!-- Google Tag Manager -->
    <script>
        (function(w, d, s, l, i) {
            w[l] = w[l] || [];
            w[l].push({
                'gtm.start': new Date().getTime(),
                event: 'gtm.js'
            });
            var f = d.getElementsByTagName(s)[0],
                j = d.createElement(s),
                dl = l != 'dataLayer' ? '&l=' + l : '';
            j.async = true;
            j.src =
                'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
            f.parentNode.insertBefore(j, f);
        })(window, document, 'script', 'dataLayer', 'GTM-PJLMKX42');
    </script>
    <!-- End Google Tag Manager -->
    <!-- Google Tag Manager (noscript) -->
    <noscript>
        <iframe src="https://www.googletagmanager.com/ns.html?id=GTM-PJLMKX42"
            height="0" width="0" style="display:none;visibility:hidden">
        </iframe>
    </noscript>
    <!-- End Google Tag Manager (noscript) -->
    <?php wp_footer() ?>
    </body>

    </html>
