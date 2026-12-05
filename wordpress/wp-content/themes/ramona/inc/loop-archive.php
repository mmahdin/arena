<div class="archive-post colm  <?php echo ($args['colm']) ? $args['colm'] : 'colm6'; ?>">
    <div>
        <a href="<?php the_permalink(); ?>" class="archive-post-image responsive-img">
            <?php the_post_thumbnail('medium-wide'); ?>
        </a>
        <div class="archive-post-content">
            <?php the_category(); ?>
            <a href="<?php the_permalink(); ?>" class="archive-post-link">
                <h3><?php the_title(); ?></h3>
                <?php if ($args['excerpt'] != 'none') : ?>
                    <p><?php echo wp_trim_words(get_the_excerpt(), 30, '...'); ?></p>
                <?php endif; ?>
            </a>
        </div>
    </div>
</div>