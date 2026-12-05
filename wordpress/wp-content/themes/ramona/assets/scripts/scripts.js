jQuery(document).ready(function ($) {
  var rankMath = {
    accordion: function () {
      $(".accordion-box h3.rank-math-question").next().hide();
      $(".accordion-box h3").click(function () {
        //Expand or collapse this panel
        $(this)
          .next()
          .slideToggle("fast", function () {
            if ($(this).hasClass("collapse")) {
              $(this).removeClass("collapse");
            } else {
              $(this).addClass("collapse");
            }
          });
        // accordion button text
        if ($(this).find(".faq-button-text").html().trim() == "بیشتر") {
          $(this).find(".faq-button-text").html("کمتر");
        } else if (
          $(this).find(".faq-button-text").html().trim() == "مشاهده بیشتر"
        ) {
          $(this).find(".faq-button-text").html("مشاهده کمتر");
        } else if ($(this).find(".faq-button-text").html().trim() == "کمتر") {
          $(this).find(".faq-button-text").html("بیشتر");
        } else {
          $(this).find(".faq-button-text").html("مشاهده بیشتر");
        }
      });

      $(".accordion-box h3").click(function () {
        if ($(this).hasClass("collapse")) {
          $(this).removeClass("collapse");
        } else {
          $(this).addClass("collapse");
        }
      });
    },
  };

  rankMath.accordion();
});

document.addEventListener("DOMContentLoaded", () => {
  let header = document.getElementById("header");
  let hamburgerButton = document.querySelector(".mobile-header-menu");
  let sideMenuDismiss = document.querySelector(".side-menu-dismiss");
  let sideMenu = document.querySelector(".side-menu");
  let menuItemsHasChildren = document.querySelectorAll(
    ".menu-item-has-children"
  );
  // let userInfoBox = document.querySelector('.user-info');
  // let userInfoText = document.querySelector('.user-info-text');
  // let userInfoInner = document.querySelector('.user-info-inner');
  // let userInfoAccess = document.querySelector('.user-info-access');
  // let logoutButton = document.querySelector('.logout-user');
  // let loginSignupButton = document.querySelector('.login-signup-button');
  // let quickSupportButton = document.querySelector('.quick-support-button');
  let hasGoBack = !!document.querySelector(".go-back");
  let hasFaq = !!document.getElementById("rank-math-faq");
  let hasToc = !!document.getElementById("rank-math-toc");
  let hasSlider = !!document.querySelector(".hero-carousel");
  // check if user is logged in or not
  // and if is logged in show the user
  // info like firstname and lastname
  // const getSelf = async () => {
  //   // Check if user data exists in localStorage
  //   const storedUserData = localStorage.getItem('ramonaUserData');

  //   if (storedUserData) {
  //     try {
  //       const userData = JSON.parse(storedUserData);
  //       // Update UI with stored user data
  //       if (userData.firstname) {
  //         userInfoText.textContent = `${userData.firstname} ${
  //           userData.lastname || ''
  //         }`;
  //         userInfoBox.classList.add('is-logged-in');
  //         loginSignupButton.style.display = 'none';

  //         const supportLink = quickSupportButton.querySelector('a');
  //         supportLink.href = 'https://panel.ramonafamily.ir/payment';
  //       }
  //       return; // Exit function since we already have user data
  //     } catch (error) {
  //       console.error('Error parsing stored user data:', error);
  //       localStorage.removeItem('ramonaUserData');
  //       // Continue with fetch since localStorage data was invalid
  //     }
  //   }

  //   try {
  //     const response = await fetch(
  //       'https://panel.ramonafamily.ir/api/v1/self',
  //       {
  //         credentials: 'include',
  //         headers: {
  //           Accept: 'application/json',
  //           'Content-Type': 'application/json',
  //         },
  //       }
  //     );

  //     if (response.status === 401) {
  //       // User is not authenticated
  //       userInfoBox.style.display = 'none';
  //       loginSignupButton.style.display = 'block';

  //       const supportLink = quickSupportButton.querySelector('a');
  //       supportLink.href = 'https://panel.ramonafamily.ir/quick-support';

  //       // Remove any stored user data
  //       localStorage.removeItem('ramonaUserData');
  //       return;
  //     }

  //     if (!response.ok) {
  //       console.error(
  //         'Error fetching user data:',
  //         response.status,
  //         response.statusText
  //       );
  //       return;
  //     }

  //     const userData = await response.json();
  //     console.log('User data:', userData);

  //     // Update UI with user data
  //     if (userData.firstname) {
  //       userInfoText.textContent = `${userData.firstname} ${
  //         userData.lastname || ''
  //       }`;
  //       userInfoBox.classList.add('is-logged-in');
  //       loginSignupButton.style.display = 'none';
  //       const supportLink = quickSupportButton.querySelector('a');
  //       supportLink.href = 'https://panel.ramonafamily.ir/payment';

  //       // Store user data in localStorage
  //       localStorage.setItem(
  //         'ramonaUserData',
  //         JSON.stringify({
  //           firstname: userData.firstname,
  //           lastname: userData.lastname,
  //         })
  //       );
  //     }
  //   } catch (error) {
  //     console.error('Failed to fetch user data:', error);
  //   }
  // };
  // getSelf();

  // logout user function
  // const logoutUser = async () => {
  //   try {
  //     const response = await fetch(
  //       'https://panel.ramonafamily.ir/api/v1/auth/logout',
  //       {
  //         method: 'POST',
  //         credentials: 'include',
  //         headers: {
  //           Accept: 'application/json',
  //           'Content-Type': 'application/json',
  //         },
  //       }
  //     );

  //     if (response.ok) {
  //       // Remove user data from localStorage
  //       localStorage.removeItem('ramonaUserData');

  //       // Update UI elements
  //       userInfoBox.classList.remove('is-logged-in');
  //       userInfoBox.style.display = 'none';
  //       loginSignupButton.style.display = 'block';

  //       // Update support link
  //       const supportLink = quickSupportButton.querySelector('a');
  //       supportLink.href = 'https://panel.ramonafamily.ir/quick-support';
  //     } else {
  //       console.error('Logout failed:', response.status, response.statusText);
  //     }
  //   } catch (error) {
  //     console.error('Error during logout:', error);
  //   }
  // };

  // Add click event listener to logout button
  // if (logoutButton) {
  //   logoutButton.addEventListener('click', logoutUser);
  // }

  // show user access in header
  // userInfoInner.addEventListener('click', function () {
  //   userInfoAccess.classList.toggle('show-access');
  // });
  // scroll event for header
  window.addEventListener("scroll", () => {
    if (window.scrollY > 0) {
      if (header.classList.contains("header-shrink")) {
        return;
      }
      header.classList.add("header-shrink");
    } else {
      header.classList.remove("header-shrink");
    }
  });
  // click hamburger icon in mobile for showing side menu
  hamburgerButton.addEventListener("click", () => {
    sideMenu.classList.add("show-side-menu");
  });
  // click dismiss icon in side menu for hiding the side menu
  sideMenuDismiss.addEventListener("click", () => {
    sideMenu.classList.remove("show-side-menu");
  });
  // click on side menu items that has sub menu
  // showing the submenu and then hiding that
  menuItemsHasChildren.forEach((item) => {
    item.addEventListener("click", () => {
      const subMenu = item.querySelector(":scope > .sub-menu");
      if (!subMenu) {
        return;
      }

      if (item.classList.contains("has-children-clicked")) {
        item.classList.remove("has-children-clicked");
      } else {
        item.classList.add("has-children-clicked");
      }
      if (subMenu.classList.contains("show-sub-menu")) {
        subMenu.classList.remove("show-sub-menu");
      } else {
        subMenu.classList.add("show-sub-menu");
      }
    });
  });
  // go back
  if (hasGoBack) {
    let goBack = document.querySelector(".go-back");
    goBack.addEventListener("click", () => {
      window.history.go(-1);
    });
  }
  // accordion
  if (hasFaq || hasToc) {
    let accordionButton = document.querySelectorAll(".accordion-box h3");
    accordionButton.forEach(function (button) {
      let accordionTitle = button.innerHTML;
      button.innerHTML = `
        <span>${accordionTitle}</span>
        <span class="faq-more-button">
          <span class="faq-button-text">
            ${
              button.classList.contains("rank-math-question")
                ? "بیشتر"
                : "مشاهده کمتر"
            }
          </span>
          <span class="faq-button-image">
            <img src="../wp-content/themes/ramona/assets/images/icons/chevron-down-blue.png">
          </span>
        </span>
      `;
    });
  }
  // slider
  if (hasSlider) {
    let slider = document.querySelector(".hero-carousel");
    let flkty = new Flickity(slider, {
      // options
      cellAlign: "left",
      prevNextButtons: false,
      draggable: false,
      autoPlay: true,
      pauseAutoPlayOnHover: false,
    });
  }
});
