jQuery(document).ready(function ($) {
  $('form.form-ajax').submit(function (event) {
    let $form = $(this);
    let $inputs = $form.find('input, select, button, textarea');
    let serializedData = $form.serialize();
    let output = '';
    $.post(
      my_ajax_object.ajax_url,
      serializedData,
      function (data, textStatus) {
        $('.ajax-load').load(' .ajax-load>');
      }
    ).fail(function () {
      console.log('ERROR');
    });

    event.preventDefault();
  });
});
