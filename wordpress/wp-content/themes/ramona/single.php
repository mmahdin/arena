<?php get_header(); ?>
<?php the_post(); ?>
<?php setPostViews($post->ID); ?>
<main class="container-fluid">
    <div class="container">
        <?php get_template_part('inc/top', 'access', array('section' => 'single', 'space' => 'margin-t-20')); ?>
        <?php
        if (has_post_format('audio')) {
            get_template_part('inc/loop', name: 'podcast');
        } elseif (in_category('workshops') || in_category('services')) {
            get_template_part('inc/loop', 'workshop');
        } else {
            get_template_part('inc/loop', 'single');
        }
        ?>
    </div>
</main>
<?php get_footer(); ?>