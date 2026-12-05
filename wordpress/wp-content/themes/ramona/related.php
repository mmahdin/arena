<div class="section-related margin-t-30">
    <div class="related-title flex space-between items-center margin-b-20">
        <div>
            <span class="font-24 color-dark-blue font-w-700">مقالات دیگر این نویسنده</span>
            <span class="font-12 color-gray-200">(12 مقاله)</span>
        </div>
        <div>
            <a class="btn-read-more" href="<?php the_permalink(); ?>">
                <span class="font-18 color-blue">مقالات بیشتر</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path d="M16.4852 6.34292L15.071 4.92871L8 11.9998L15.0711 19.0708L16.4853 17.6566L10.8284 11.9998L16.4852 6.34292Z" fill="#2788FF" />
                </svg>
            </a>
        </div>
    </div>
    <div class="related-wrapper">
        <?php
        // $tags = wp_get_post_tags($post->ID);
        $category = wp_get_post_categories($post->ID);
        $args = array('post__not_in' => array($post->ID), 'posts_per_page' => 2, 'category__in' => $category);
        query_posts($args);
        ?>
        <?php while (have_posts()) : the_post() ?>
            <?php //get_template_part('inc/loop', 'archive', array('colm' => 'colm4', 'excerpt' => 'none')) 
            ?>
            <article class="mag-article">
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
                    <div class="article-date font-18 color-first-secondary">
                        <?php the_date('j F, Y') ?>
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
        wp_reset_query() ?>
    </div>
</div>