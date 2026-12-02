import { useId } from 'react';

// Ô nhập dùng chung: label + input/select/textarea + thông báo lỗi
// Dùng: <FormField label="Email" name="email" value={...} onChange={...} error={...} />
//       <FormField as="select" ...><option>...</option></FormField>
const FormField = ({ label, error, as: Tag = 'input', children, ...rest }) => {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Tag
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...rest}
      >
        {children}
      </Tag>
      {error && (
        <p id={`${id}-error`} className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

export default FormField;