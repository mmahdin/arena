<?php get_header(); ?>
<div class="container-fluid">
    <div class="container">
        <div class="not-found-wrapper">
            <div class="responsive-img">
                <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/404-new.png'); ?>" alt="not found image">
            </div>
            <div class="not-found-text">
                <span>صفحه مورد نظر یافت نشد</span>
            </div>
            <div>
                <div class="btn-read-more button button-primary display-inline-block go-back">
                    <span>بازگشت</span>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                        <path d="M16.4852 6.34292L15.071 4.92871L8 11.9998L15.0711 19.0708L16.4853 17.6566L10.8284 11.9998L16.4852 6.34292Z" fill="#ffffff" />
                    </svg>
                </div>
            </div>
        </div>
    </div>
</div>
<?php get_footer(); ?>