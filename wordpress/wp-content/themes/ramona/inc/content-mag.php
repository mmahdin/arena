<?php
/* 
    mag content: we will show 4 posts of mag category in this section
    ==> we will use grid template for seperating the featured post
    ==> from other posts, featured post will be shown in the right-hand side
    ==> and the other posts will be shown in the left-hand side
*/
?>
<section class="container-fluid content-mag">
  <div class="container">
    <div class="content-mag-wrapper">
      <div class="content-mag-title align-center">
        <h3 class="margin-b-20">مجله رامونا</h3>
      </div>
      <div class="mag-articles-wrapper">
        <?php $i = 1; ?>
        <?php $args = array('showposts' => 4, 'category_name' => "articles"); ?>
        <?php query_posts($args); ?>
        <?php while (have_posts()) : the_post(); ?>
          <?php if ($i == 1): ?>
            <article class="mag-article mag-article-<?php echo $i ?>">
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
                <div class="article-excerpt font-20 color-dark-blue margin-t-10">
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
          <?php else: ?>
            <article class="mag-article-<?php echo $i ?> flex flex-wrap">
              <section class="colm-5 colm article-image">
                <figure>
                  <a href="<?php the_permalink(); ?>" class="responsive-img">
                    <?php the_post_thumbnail('medium'); ?>
                  </a>
                  <figcaption class="mag-article-tags margin-t-10">
                    <?php the_tags('', '') ?>
                  </figcaption>
                </figure>
              </section>
              <section class="colm-7 colm article-details pad-r-25">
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
                <div>
                  <div class="side-article-title font-18 font-w-700">
                    <a class="color-dark-blue" href="<?php the_permalink(); ?>">
                      <?php the_title() ?>
                    </a>
                  </div>
                  <div class="side-article-excerpt margin-t-5">
                    <?php the_excerpt() ?>
                  </div>
                </div>
                <div class="article-read align-left margin-t-35">
                  <a href="<?php the_permalink(); ?>">
                    <span class="color-blue">خواندن</span>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path d="M16.4852 6.34292L15.071 4.92871L8 11.9998L15.0711 19.0708L16.4853 17.6566L10.8284 11.9998L16.4852 6.34292Z" fill="#2788FF" />
                    </svg>
                  </a>
                </div>
              </section>
            </article>
          <?php endif; ?>
        <?php $i++;
        endwhile;
        wp_reset_query(); ?>
      </div>
      <div class="mag-read-more align-center margin-t-50">
        <a class="btn-read-more button button-primary display-inline-block" href="<?php echo home_url("category/articles") ?>">
          <span>بیشتر</span>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M16.4852 6.34292L15.071 4.92871L8 11.9998L15.0711 19.0708L16.4853 17.6566L10.8284 11.9998L16.4852 6.34292Z" fill="#ffffff" />
          </svg>
        </a>
      </div>
    </div>
  </div>
</section>