<?php
/* 
    hope content: we will show some kpis and some text
    ==> we will use grid or flex to show the kpis
    ==> we will have the kpis in the right-hand side
    ==> and the other texts will be shown in the left-hand side
*/
?>
<section class="container-fluid content-hope colm-12">
  <div class="container">
    <div class="content-hope-wrapper flex items-center flex-wrap">
      <div class="hope-kpis">
        <!-- hope kpi -->
        <div class="hope-kpi first-kpi">
          <div class="hope-kpi-icon">
            <img height="65" src="<?php echo get_template_directory_uri(); ?>/assets/images/icons/kpi-first.png" alt="hope-icon-1">
          </div>
          <div class="hope-kpi-text pad-r-15">
            <h3>+۵k</h3>
            <p>خانواده بهره‌مند</p>
          </div>
        </div>
        <!-- hope kpi -->
        <div class="hope-kpi second-kpi">
          <div class="hope-kpi-icon">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/icons/kpi-second.png" alt="hope-icon-2">
          </div>
          <div class="hope-kpi-text pad-r-15">
            <h3>+۲۵۰</h3>
            <p>شریک خیریه</p>
          </div>
        </div>
        <!-- hope kpi -->
        <div class="hope-kpi third-kpi">
          <div class="hope-kpi-icon">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/icons/kpi-third.png" alt="hope-icon-3">
          </div>
          <div class="hope-kpi-text pad-r-15">
            <h3>+۲k</h3>
            <p>پروژه خیریه</p>
          </div>
        </div>
      </div>
      <div class="hope-texts">
        <div>
          <h3 class="font-32 margin-b-20">
            هر دست شما، نور امیدی برای زندگی‌ها
          </h3>
          <p class="color-light-blue font-18">
            با اهدا کمک‌های مالی خود، به افرادی که به یاری شما نیاز دارند، زندگی‌ای بهتر ببخشید.
          </p>
          <div class="hope-button align-left margin-t-35">
            <a class="button button-primary font-w-700 display-inline-block" href="https://panel.ramonafamily.ir" target="_blank">
              <span>حمایت می‌کنم</span>
            </a>
          </div>
        </div>
        <div class="margin-t-50 mobile-hide">
          <ul class="flex flex-wrap font-15">
            <li class="flex justify-center items-center">
              <span>
                <img width="32" height="32" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/idea.svg'); ?>" alt="bulb icon">
              </span>
              <span class="pad-r-5">
                حمایت از کودکان بی‌سرپرست
              </span>
            </li>
            <li class="flex justify-center items-center margin-r-10">
              <span>
                <img width="32" height="32" src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/icons/speak.svg'); ?>" alt="speak icon">
              </span>
              <span class="pad-r-5">
                فراهم کردن فرصت‌های آموزشی و تحصیلی
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</section>