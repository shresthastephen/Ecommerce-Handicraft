/**
 * Submits a hidden POST form to redirect the browser to eSewa's hosted payment page.
 */
export function submitEsewaForm(
  formUrl: string,
  formData: Record<string, string>,
) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = formUrl;

  Object.entries(formData).forEach(([key, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = key;
    input.value = String(value);
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
}

