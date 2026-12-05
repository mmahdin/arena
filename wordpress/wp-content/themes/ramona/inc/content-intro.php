<?php
/* 
    intro content: we have 2 sections in this content
    1.intro text
    2.intro image
    ==> in the intro text section we show the main title and other texts
    ==> in the intro image section we show just an image
*/
?>
<section class="container-fluid content-intro colm-12">
    <div class="container">
        <div class="intro-wrapper flex space-between">
            <!-- intro text section -->
            <section class="intro-text colm-60 colm">
                <div class="intro-text-box">
                    <div>
                        <h1 class="pad-b-20">رامونا، مشاور و همراه شما در مسیر فرزندخواندگی</h1>
                        <p>
                            شما می‌توانید درباره همه دغدغه‌های خود برای فرزندخواندگی از مشاوره رایگان تیم حقوقی و روان‌شناسی رامونا کمک بگیرید.
                        </p>
                        <div>
                            <a class="button button-primary display-inline-block" href="<?php echo esc_url(home_url('/services/facilitating-adoption-process/')); ?>" target="_blank">
                                آغاز مسیر فرزندپذیری
                            </a>
                        </div>
                    </div>
                </div>
                <?php
                /* 
                    order of sections's display will change if we are in mobile
                    if we are in mobile first we must have text,image then description
                    and if not text with description and then image
                */
                ?>
                <?php if (wp_is_mobile()) { ?>
                    <div class="intro-vector-wrapper">
                        <div class="intro-vector responsive-img colm6-mobile">
                            <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/first-hero.png'); ?>" alt="hero image">
                        </div>
                    </div>
                <?php } else { ?>
                    <div class="intro-description">
                        <ul class="flex space-between flex-wrap font-14">
                            <li class="flex justify-center items-center">
                                <span>
                                    <img width="32" height="32" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/idea.svg'); ?>" alt="bulb icon">
                                </span>
                                <span class="pad-r-5">
                                    مشاوره رایگان فرزندخواندگی
                                </span>
                            </li>
                            <li class="flex justify-center items-center">
                                <span>
                                    <img width="32" height="32" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/briefcase.svg'); ?>" alt="briefcase icon">
                                </span>
                                <span class="pad-r-5">
                                    همراهی مادام‌العمر با خانواده فرزندپذیر
                                </span>
                            </li>
                            <li class="flex justify-center items-center">
                                <span>
                                    <img width="32" height="32" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/speak.svg'); ?>" alt="speak icon">
                                </span>
                                <span class="pad-r-5">
                                    برگزاری وبینارهای تخصصی فرزندپذیری
                                </span>
                            </li>
                        </ul>
                    </div>
                <?php } ?>
            </section>
            <?php if (wp_is_mobile()) { ?>
                <div class="intro-description">
                    <ul class="flex space-between flex-wrap">
                        <li class="flex justify-center items-center margin-b-10">
                            <span>
                                <img width="32" height="32" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/idea.svg'); ?>" alt="bulb icon">
                            </span>
                            <span class="pad-r-10">
                                تکنیک‌های مدرن فرزندپروری
                            </span>
                        </li>
                        <li class="flex justify-center items-center margin-b-10">
                            <span>
                                <img width="32" height="32" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/briefcase.svg'); ?>" alt="briefcase icon">
                            </span>
                            <span class="pad-r-10">
                                راهنمایی سلامت و تغذیه کودک
                            </span>
                        </li>
                        <li class="flex justify-center items-center margin-b-10">
                            <span>
                                <img width="32" height="32" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/speak.svg'); ?>" alt="speak icon">
                            </span>
                            <span class="pad-r-10">
                                پرورش خلاقیت و هوش کودکان
                            </span>
                        </li>
                    </ul>
                </div>
            <?php } else { ?>
                <!-- intro image section -->
                <section class="intro-vector responsive-img colm-40 colm">
                    <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/first-hero.png'); ?>" alt="hero image">
                </section>
            <?php } ?>
        </div>
    </div>
</section>
