<?php get_header(); ?>
<main class="container-fluid">
    <section>
        <div class="container">
            <?php get_template_part('inc/top', 'access', array('section' => 'archive', 'space' => 'pad-b-30')); ?>
            <div>
                <h1 class="archive-title">
                    <span>نتایج جستجوی : </span>
                    "<?php the_search_query(); ?>"
                </h1>
            </div>
            <div class="archive-top-wrapper flex space-between flex-wrap gap-35">
                <?php
                $args = array('posts_per_page' => 3, 'cat' => $cat);
                $post_feature = array();
                ?>
                <?php query_posts($args); ?>
                <?php if (have_posts()): ?>
                    <?php while (have_posts()) : the_post(); ?>
                        <article class="mag-article flex-1 colm">
                            <section class="article-image">
                                <figure>
                                    <a class="display-block responsive-img" href="<?php the_permalink(); ?>">
                                        <?php the_post_thumbnail('large'); ?>
                                    </a>
                                    <figcaption class="mag-article-tags pad-t-20">
                                        <?php the_tags('', '') ?>
                                    </figcaption>
                                </figure>
                            </section>
                            <section class="article-details margin-t-20">
                                <div class="flex space-between items-center margin-b-15">
                                    <div class="flex items-center">
                                        <div class="article-author-avatar">
                                            <?php //echo get_avatar($post->post_author); 
                                            ?>
                                            <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/avatar-gray.png'); ?>" alt="author avatar">
                                        </div>
                                        <div class="font-18 color-first-secondary pad-r-5">
                                            <?php echo get_the_author_meta('display_name'); ?>
                                        </div>
                                    </div>
                                    <div class="article-date font-18 color-first-secondary">
                                        <?php the_date('j F, Y') ?>
                                    </div>
                                </div>
                                <div class="article-title font-24 font-w-700 margin-t-10">
                                    <a class="color-dark-blue" href="<?php the_permalink(); ?>">
                                        <?php the_title() ?>
                                    </a>
                                </div>
                                <div class="article-excerpt font-18 color-dark-blue margin-t-10">
                                    <?php the_excerpt() ?>
                                </div>
                                <div class="article-read align-left margin-t-10">
                                    <a href="<?php the_permalink(); ?>">
                                        <span class="font-18 color-blue">خواندن</span>
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                                            <path d="M16.4852 6.34292L15.071 4.92871L8 11.9998L15.0711 19.0708L16.4853 17.6566L10.8284 11.9998L16.4852 6.34292Z" fill="#2788FF" />
                                        </svg>
                                    </a>
                                </div>
                            </section>
                        </article>
                    <?php
                        $post_feature[] = $post->ID;
                    endwhile;
                    wp_reset_query();
                    ?>
                <?php else: ?>
                    <section class="no-results clearfix">
                        <h2 class="title">
                            <span class="post-title">چیزی پیدا نشد</span>
                        </h2>
                        <div class="post-summary">
                            <p>با عرض پوزش، مطلبی با موضوع شما یافت نشده، لطفا با کلمه دیگر جستجو کنید.</p>
                        </div>
                    </section>
                <?php endif; ?>
            </div>
        </div>
    </section>
    <section class="archive-bottom-section container-fluid">
        <div class="container">
            <div class="archive-bottom-wrapper flex">
                <div class="colm-8 colm">
                    <div class="archive-bottom-posts">
                        <?php $args = array('posts_per_page' => 4, 'post__not_in' => $post_feature, 'paged' => $paged, 'cat' => $cat); ?>
                        <?php query_posts($args); ?>
                        <?php while (have_posts()): the_post(); ?>
                            <article class="mag-article colm">
                                <section class="article-image">
                                    <figure>
                                        <a class="display-block responsive-img" href="<?php the_permalink(); ?>">
                                            <?php the_post_thumbnail('large'); ?>
                                        </a>
                                        <figcaption class="mag-article-tags pad-t-20">
                                            <?php the_tags('', '') ?>
                                        </figcaption>
                                    </figure>
                                </section>
                                <section class="article-details margin-t-20">
                                    <div class="flex space-between items-center margin-b-15">
                                        <div class="flex items-center">
                                            <div class="article-author-avatar">
                                                <?php //echo get_avatar($post->post_author); 
                                                ?>
                                                <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/avatar-gray.png'); ?>" alt="author avatar">
                                            </div>
                                            <div class="font-18 color-first-secondary pad-r-5">
                                                <?php echo get_the_author_meta('display_name'); ?>
                                            </div>
                                        </div>
                                        <div class="article-date font-18 color-first-secondary">
                                            <?php the_date('j F, Y') ?>
                                        </div>
                                    </div>
                                    <div class="article-title font-24 font-w-700 margin-t-10">
                                        <a class="color-dark-blue" href="<?php the_permalink(); ?>">
                                            <?php the_title() ?>
                                        </a>
                                    </div>
                                    <div class="article-excerpt font-18 color-dark-blue margin-t-10">
                                        <?php the_excerpt() ?>
                                    </div>
                                    <div class="article-read align-left margin-t-10">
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
                    <div class="pad-t-50">
                        <?php ramona_page_navi(); ?>
                    </div>
                </div>
                <?php get_template_part('inc/sidebar', 'popular', array('colm' => 'colm', 'colm-4' => 'colm-4')) ?>
            </div>
        </div>
    </section>
</main>
<?php get_footer(); ?>