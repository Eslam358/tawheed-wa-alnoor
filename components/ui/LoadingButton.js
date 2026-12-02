/**
 * زرار بعلامة تحميل: وهو loading بيتعطّل وبيظهر spinner، فالعميل مايقدرش يدوس تاني.
 */
export default function LoadingButton({
  loading = false,
  loadingText,
  children,
  className = "",
  disabled = false,
  type = "button",
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      {...rest}
    >
      {loading && (
        <span
          className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      {loading && loadingText ? loadingText : children}
    </button>
  );
}
