<?php /* Template Name: contact-us */ ?>
<?php get_header() ?>
<main>
  <section class="top-contact-us"></section>
  <section class="bottom-contact-us">
    <div class="flex space-between pad-b-30">
      <div class="breadcrumbs">
        <?php if (function_exists('rank_math_the_breadcrumbs')) rank_math_the_breadcrumbs(); ?>
      </div>
      <div class="go-back flex">
        <span>
          بازگشت
        </span>
        <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/chevron-left.svg'); ?>" alt="chevron left icon">
      </div>
    </div>
    <div class="align-center">
      <h1>
        تماس با ما
      </h1>
      <p>
        ارتباط پیوسته رامونا، در سریع‌ترین زمان پاسخگوی شما هستیم..
      </p>
    </div>
    <div>
      <div class="flex space-between gap-20">
        <div>
          <div>
            <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/call.png'); ?>" alt="phone icon">
          </div>
          <div>
            <h3>
              شماره تماس
            </h3>
            <p>
              ۰۲۱-۴۹۲۷۵۷۷۷
            </p>
          </div>
        </div>
        <!--  -->
        <div>
          <div>
            <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/location.png'); ?>" alt="location icon">
          </div>
          <div>
            <h3>
              نشانی
            </h3>
            <p>
              تهران، میدان آزادی، اتوبان لشگری،
              کارخانه نوآوری آزادی
            </p>
          </div>
        </div>
        <!--  -->
        <div>
          <div>
            <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/sms.png'); ?>" alt="mail icon">
          </div>
          <div>
            <h3>
              مکاتبه ایمیلی
            </h3>
            <p>
              pr@ramonafamily.ir
            </p>
          </div>
        </div>
        <!--  -->
        <div>
          <div>
            <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/clock.png'); ?>" alt="clock icon">
          </div>
          <div>
            <h3>
              ساعات کاری
            </h3>
            <p>
              شنبه تا چهارشنبه، ۱۰ الی ۱۳
            </p>
          </div>
        </div>
      </div>
    </div>
    <div>
      <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/location-map.png'); ?>" alt="location map">
    </div>
  </section>
</main>
<?php get_footer() ?>