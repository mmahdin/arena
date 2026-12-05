<div class="single-post-wrapper gap-40 margin-t-50">
  <div class="single-post-inner margin-b-20">
    <h1 class="single-post-title font-w-700 color-dark-blue margin-b-20">
      <?php the_title() ?>
    </h1>
    <div class="single-post-image">
      <figure>
        <a class="display-block responsive-img" href="<?php the_permalink(); ?>">
          <?php the_post_thumbnail('large'); ?>
        </a>
        <figcaption class="mag-article-tags pad-t-20">
          <?php the_tags('', '') ?>
        </figcaption>
      </figure>
    </div>
    <div class="flex space-between items-center margin-b-20 margin-t-20">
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
    <div class="single-post-excerpt font-18 margin-b-20">
      <?php the_excerpt() ?>
    </div>
    <div class="single-post-content">
      <?php the_content() ?>
    </div>
    <div class="single-post-tags margin-t-50">
      <?php the_tags('', '') ?>
    </div>
    <div class="single-post-share margin-t-30 margin-b-15 pad-b-15 align-center">
      <h4>
        اشتراک گذاری مقاله از طریق:
      </h4>
      <div class="flex justify-center items-center margin-t-20">
        <ul>
          <li>
            <a aria-label="Whatsapp" href="whatsapp://send?text=<?php the_permalink(); ?>" target="_blank">
              <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/whatsapp-gray.png'); ?>" alt="whatsapp logo">
            </a>
          </li>
          <li>
            <a aria-label="Telegram" href="https://telegram.me/share/url?url=<?php echo urlencode(get_permalink()); ?>&text=<?php echo urlencode(get_the_title()); ?>" target="_blank">
              <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/telegram-gray.png'); ?>" alt="telegram logo">
            </a>
          </li>
        </ul>
      </div>
    </div>
    <div class="single-post-author margin-t-20">
      <div class="flex items-center">
        <div>
          <img class="display-block" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/avatar-gray.png'); ?>" alt="author avatar">
        </div>
        <div class="pad-r-10 color-dark-blue">
          <span class="author-extra-text">به قلم:</span>
          <span class="font-w-700"><?php the_author() ?></span>
        </div>
      </div>
      <div class="margin-t-10">
        <?php the_author_meta('description') ?>
      </div>
    </div>
    <?php get_template_part('related') ?>
    <div class="comment-container margin-t-50">
      <div class="pad-b-20">
        <h3>
          دیدگاه خود را برای ما ارسال کنید.
        </h3>
      </div>
      <div class="single-comment-wrapper">
        <?php comments_template(); ?>
      </div>
    </div>
  </div>
  <?php get_template_part('inc/sidebar', 'popular') ?>
</div>
