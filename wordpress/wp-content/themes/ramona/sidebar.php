<aside class="sidebar colm colm4">
    <?php get_template_part('inc/sidebar', 'popular'); ?>
    <?php if (is_active_sidebar('sidebar-main')) { ?>
        <div class="widget">
            <?php dynamic_sidebar('sidebar-main'); ?>
        </div>
    <?php } ?>
</aside>