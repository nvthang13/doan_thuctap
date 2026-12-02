// Đưa lỗi từng trường của backend ({ field: 'email', message: '...' }) vào đúng ô trong Form của antd.
// "imageUrls.0" -> ['imageUrls', 0] vì antd cần đường dẫn dạng mảng với ô nằm trong danh sách.
export const showFormErrors = (form, error) => {
  form.setFields(
    error.errors.map(({ field, message }) => ({
      name: field.split('.').map((part) => (/^\d+$/.test(part) ? Number(part) : part)),
      errors: [message],
    })),
  );
};
