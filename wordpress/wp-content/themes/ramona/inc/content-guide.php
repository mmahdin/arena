<?php
/* 
    guide content: we will show some images and texts in this section
    ==> we will have three differnt section in this content
    ==> 1. right box
    ==> 2. middle box
    ==> 3. left box
    ==> we will have two images in the right box
    ==> we will have some heading and paragraph in the middle
    ==> we will have another two images in the left box
*/
?>
<section class="container-fluid content-guide colm-12">
  <div class="container">
    <div class="content-guide-wrapper flex items-center flex-wrap">
      <!-- right box -->
      <div class="content-guide-right colm-3 relative mobile-hide">
        <!-- guide image -->
        <div class="content-guide-image relative">
          <div class="guide-image-inner">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/guide-mask-1.png" alt="guide-1" class="img-fluid">
          </div>
        </div>
        <!-- guide image -->
        <div class="content-guide-image relative">
          <div class="guide-image-inner">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/guide-mask-2.png" alt="guide-2" class="img-fluid">
          </div>
        </div>
      </div>
      <!-- middle box -->
      <div class="content-guide-middle colm-6">
        <div class="guide-middle-inner">
          <h2 class="color-dark-blue">رامونا، راهنمای شما برای سرپرستی موقت کودکان در انتظار حمایت</h2>
          <p class="font-20 color-light-blue margin-t-25 margin-b-25">
            با مشارکت در طرح میزبان به کودکان نیازمند حمایت و محبت، فرصتی برای تجربه حضور در خانواده ایمن بدهید.
          </p>
          <div>
            <a class="button button-primary font-w-700 display-inline-block" href="<?php echo esc_url(home_url('/services/hosting-plan-process/')); ?>" target="_blank">
              <!-- <img src="<?php //echo get_template_directory_uri(); 
                              ?>/assets/images/icons/user-two-tone.svg" alt="user icon"> -->
              <span>مشاوره طرح میزبان</span>
            </a>
          </div>
        </div>
      </div>
      <!-- left box -->
      <div class="content-guide-left colm-3 relative mobile-hide">
        <!-- guide image -->
        <div class="content-guide-image relative">
          <div class="guide-image-inner">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/guide-mask-3.png" alt="guide-1" class="img-fluid">
          </div>
        </div>
        <!-- guide image -->
        <div class="content-guide-image relative">
          <div class="guide-image-inner">
            <img src="<?php echo get_template_directory_uri(); ?>/assets/images/guide-mask-4.png" alt="guide-2" class="img-fluid">
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
