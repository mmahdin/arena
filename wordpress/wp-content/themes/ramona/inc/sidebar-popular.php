<?php $args['colm'] = $args['colm'] ?? null; ?>
<?php $args['colm-4'] = $args['colm-4'] ?? null; ?>
<aside class="archive-sidebar margin-b-20 <?php echo $args['colm'] ? $args['colm'] : ''; ?> <?php echo $args['colm-4'] ? $args['colm-4'] : ''; ?>">
    <div class="sidebar-wrapper">
        <div class="sidebar-most-visited">
            <div class="most-visited-inner">
                <div class="pad-b-20">
                    <span class="font-18 color-dark-blue font-w-700">پربازدیدترین مطالب</span>
                </div>
                <div>
                    <?php $args = array(
                        'posts_per_page' => 3,
                        'meta_key' => 'views-count',
                        'orderby' => 'meta_value_num',
                        'order' => 'DESC',
                    )
                    ?>
                    <?php query_posts($args); ?>
                    <?php while (have_posts()): the_post(); ?>
                        <article class="margin-b-20">
                            <section class="flex">
                                <div class="most-visited-image colm-5 colm">
                                    <figure>
                                        <a class="display-block responsive-img" href="<?php the_permalink(); ?>">
                                            <?php the_post_thumbnail(array(160, 160)); ?>
                                        </a>
                                    </figure>
                                </div>
                                <div class="colm-7 colm pad-r-20">
                                    <div class="margin-b-10 font-w-700 most-visited-title">
                                        <?php the_title() ?>
                                    </div>
                                    <div class="most-visited-desc font-14">
                                        <?php the_excerpt() ?>
                                    </div>
                                </div>
                            </section>
                            <section class="flex space-between items-center">
                                <div class="flex items-center">
                                    <div class="most-visited-author">
                                        <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/avatar-gray.png'); ?>" alt="author avatar">
                                    </div>
                                    <div class="font-14 color-first-secondary pad-r-10">
                                        <div>
                                            <span><?php echo get_the_author_meta('display_name'); ?></span>
                                        </div>
                                        <div>
                                            <span><?php the_date('j F, Y') ?></span>
                                        </div>
                                    </div>
                                </div>
                                <div class="article-read">
                                    <a href="<?php the_permalink(); ?>">
                                        <span class="font-18 color-blue">خواندن</span>
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                                            <path d="M16.4852 6.34292L15.071 4.92871L8 11.9998L15.0711 19.0708L16.4853 17.6566L10.8284 11.9998L16.4852 6.34292Z" fill="#2788FF" />
                                        </svg>
                                    </a>
                                </div>
                            </section>
                        </article>
                    <?php endwhile;
                    wp_reset_query(); ?>
                </div>
            </div>
        </div>
        <div class="sidebar-widgets margin-t-30">
            <div class="sidebar-widgets-wrapper">
                <div class="sidebar-widget flex space-between items-center pad-15 margin-b-10">
                    <div>
                        <span class="font-18 font-w-700 color-dark-blue">مقالات</span>
                    </div>
                    <div class="article-read">
                        <a href="<?php echo esc_url(home_url('/blog/category/mag/articles/')); ?>">
                            <span class="font-18 color-blue">خواندن</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                                <path d="M16.4852 6.34292L15.071 4.92871L8 11.9998L15.0711 19.0708L16.4853 17.6566L10.8284 11.9998L16.4852 6.34292Z" fill="#2788FF" />
                            </svg>
                        </a>
                    </div>
                </div>
                <!-- sidebar item -->
                <div class="sidebar-widget flex space-between items-center pad-15 margin-b-10">
                    <div>
                        <span class="font-18 font-w-700 color-dark-blue">پادکست ها</span>
                    </div>
                    <div class="article-read">
                        <a href="<?php echo esc_url(home_url('/blog/category/mag/podcasts/')); ?>">
                            <span class="font-18 color-blue">شنیدن</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                                <path d="M16.4852 6.34292L15.071 4.92871L8 11.9998L15.0711 19.0708L16.4853 17.6566L10.8284 11.9998L16.4852 6.34292Z" fill="#2788FF" />
                            </svg>
                        </a>
                    </div>
                </div>
                <!-- sidebar item -->
                <div class="sidebar-widget flex space-between items-center pad-15 margin-b-10">
                    <div>
                        <span class="font-18 font-w-700 color-dark-blue">ویدیوها</span>
                    </div>
                    <div class="article-read">
                        <a href="<?php echo esc_url(home_url('/blog/category/mag/videos/')); ?>">
                            <span class="font-18 color-blue">دیدن</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                                <path d="M16.4852 6.34292L15.071 4.92871L8 11.9998L15.0711 19.0708L16.4853 17.6566L10.8284 11.9998L16.4852 6.34292Z" fill="#2788FF" />
                            </svg>
                        </a>
                    </div>
                </div>
                <!-- sidebar item -->
                <!-- <div class="sidebar-widget flex space-between items-center pad-15 margin-b-10">
                    <div>
                        <span class="font-18 font-w-700 color-dark-blue">قصه های رامونا</span>
                    </div>
                    <div class="article-read">
                        <a href="<?php the_permalink(); ?>">
                            <span class="font-18 color-blue">خواندن</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                                <path d="M16.4852 6.34292L15.071 4.92871L8 11.9998L15.0711 19.0708L16.4853 17.6566L10.8284 11.9998L16.4852 6.34292Z" fill="#2788FF" />
                            </svg>
                        </a>
                    </div>
                </div> -->
                <!-- sidebar item -->
                <div class="sidebar-widget flex space-between items-center pad-15 margin-b-10">
                    <div>
                        <span class="font-18 font-w-700 color-dark-blue">صفحه خبر رامونا</span>
                    </div>
                    <div class="article-read">
                        <a href="<?php echo esc_url(home_url('/blog/category/%d8%a7%d8%ae%d8%a8%d8%a7%d8%b1/')); ?>">
                            <span class="font-18 color-blue">خواندن</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                                <path d="M16.4852 6.34292L15.071 4.92871L8 11.9998L15.0711 19.0708L16.4853 17.6566L10.8284 11.9998L16.4852 6.34292Z" fill="#2788FF" />
                            </svg>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </div>
</aside>
