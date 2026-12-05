<?php
/*
  guard and services content: we have 2 sections in this content
  1.guard section
  2.services section
  ==> in the guard section we have 2 items
  1.guard text
  2.guard image
  ==> in the srvices section we have 2 items
  1.services title
  2.services cards
*/
?>
<section class="container-fluid content-services">
  <div class="container">
    <div class="services-wrapper pad-t-50 pad-b-50">
      <!-- guard section -->
      <section class="guard-section flex space-between items-center flex-wrap">
        <!-- guard text -->
        <div class="colm-60 colm guard-text">
          <h3 class="pad-b-20">رامونا، نگهبان عاقل</h3>
          <p>
            خانواده، سنگ‌بنای جامعه‌پذیری و هویت کودکان است. تجربه زندگی در خانواده‌ای ایمن، هم حق هر کودک و هم نیاز حیاتی آن‌هاست. با این باور، موسسه رامونا در سال ۱۳۹۸ برای حمایت از خانواده‌های فرزندپذیر تأسیس شد.
          </p>
        </div>
        <!-- guard image -->
        <div class="guard-image-wrapper colm">
          <div class="responsive-img colm8-mobile">
            <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/services-image.jpg'); ?>" alt="services image">
          </div>
        </div>
      </section>
      <!-- services section -->
      <section class="services-section pad-t-50">
        <h3>خدمات ما</h3>
        <!-- services cards -->
        <div class="services-cards">
          <!-- service card -->
          <div class="service-card-wrapper flex-1">
            <div class="service-card">
              <section class="service-card-head">
                <div class="card-head-icon relative">
                  <img class="display-block" height="62" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/love.svg'); ?>" alt="love icon">
                </div>
                <div class="card-head-text">
                  <span>اجرای فرآیند طرح میزبان</span>
                </div>
              </section>
              <section class="service-card-desc pad-t-10 pad-b-25">
                <p>
                  با همراهی رامونا تجربه حضور در خانواده را
                  به کودکان در انتظار حمایت هدیه دهید.
                </p>
              </section>
              <section class="service-card-footer align-left">
                <a class="button button-link" href="<?php echo esc_url(home_url('/services/hosting-plan-process/')); ?>">
                  <span>درخواست میزبانی</span>
                  <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/chevron-left.svg'); ?>" alt="chevron left icon">
                </a>
              </section>
            </div>
          </div>
          <!-- service card -->
          <div class="service-card-wrapper flex-1">
            <div class="service-card">
              <section class="service-card-head">
                <div class="card-head-icon relative">
                  <img class="display-block" height="62" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/solidarity.svg'); ?>" alt="solidarity icon">
                </div>
                <div class="card-head-text">
                  <span>تسهیل فرآیند فرزندخواندگی</span>
                </div>
              </section>
              <section class="service-card-desc pad-t-10 pad-b-25">
                <p>
                  با مشاوره‌ رامونا می‌توانید در کمترین زمان
                  کودک خود را در آغوش بگیرید.
                </p>
              </section>
              <section class="service-card-footer align-left">
                <a class="button button-link" href="<?php echo esc_url(home_url('/services/facilitating-adoption-process/')); ?>">
                  <span>درخواست فرزندپذیری</span>
                  <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/chevron-left.svg'); ?>" alt="chevron left icon">
                </a>
              </section>
            </div>
          </div>
          <!-- service card -->
          <div class="service-card-wrapper flex-1">
            <div class="service-card">
              <section class="service-card-head">
                <div class="card-head-icon relative">
                  <img class="display-block" height="62" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/charity.svg'); ?>" alt="charity icon">
                </div>
                <div class="card-head-text">
                  <span>مشاوره آنلاین فرزند‌پذیری</span>
                </div>
              </section>
              <section class="service-card-desc pad-t-10 pad-b-25">
                <p>
                  رامونا برای مشاوره تخصصی مسائل
                  خانوادگی و حقوقی همراه شماست.
                </p>
              </section>
              <section class="service-card-footer align-left">
                <a class="button button-link" href="<?php echo esc_url(home_url('/services/online-adoption-consultation/')); ?>">
                  <span>درخواست مشاوره</span>
                  <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/chevron-left.svg'); ?>" alt="chevron left icon">
                </a>
              </section>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</section>
