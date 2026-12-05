<?php get_header();
the_post(); ?>
<?php
if (is_page(14256)) {
    $content_class = 'about-ramona-content';
    $main_class = '';
    $container_class = '';
} elseif (is_page(6342)) {
    $content_class = 'faq-content colm8 colm';
    $main_class = 'faq-main-wrapper';
    $container_class = 'faq-container';
}
?>
<main class="<?php echo $main_class ?>">
    <section class="container-fluid">
        <div class="container <?php echo $container_class; ?>">
            <div class="entry-content <?php echo $content_class; ?>">
                <?php the_content(); ?>
            </div>
        </div>
    </section>
    <?php if ($content_class === 'faq-content colm8 colm') : ?>
        <section class="container-fluid need-contact-section">
            <div class="need-contact colm8 colm flex-wrap">
                <div class="need-contact-box">
                    <div class="need-contact-inner need-contact-question">
                        <div class="need-contact-title">
                            <span>سوالی دارید؟ از فرم تماس با ما استفاده کنید</span>
                        </div>
                        <div class="need-contact-link">
                            <a href="<?php echo home_url('/contact') ?>" class="outlined-button outlined-white">
                                <span class="outlined-button-text">تماس با ما</span>
                                <span class="outlined-button-icon">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="#ffffff" class="bi bi-arrow-left" viewBox="0 0 16 16">
                                        <path fill-rule="evenodd" d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8z" />
                                    </svg>
                                </span>
                            </a>
                        </div>
                    </div>
                </div>
                <div class="need-contact-box">
                    <div class="need-contact-inner need-contact-adviser">
                        <div class="need-contact-title">
                            <span>نیاز به مشاوره دارید؟ با مشاوران رامونا صحبت کنید</span>
                        </div>
                        <div class="need-contact-link">
                            <a href="<?php echo home_url('/book-consultation') ?>" class="outlined-button outlined-white">
                                <span class="outlined-button-text">رزرو وقت مشاوره</span>
                                <span class="outlined-button-icon">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="#ffffff" class="bi bi-arrow-left" viewBox="0 0 16 16">
                                        <path fill-rule="evenodd" d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8z" />
                                    </svg>
                                </span>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    <?php endif; ?>
</main>
<?php get_footer(); ?>