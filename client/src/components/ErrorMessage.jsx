const ErrorMessage = ({ error }) =>
  error ? (
    <p className="error" role="alert">
      {error.message ?? String(error)}
    </p>
  ) : null;

export default ErrorMessage;