/**
 * Logo nhà cung cấp cho nút đăng nhập xã hội, vẽ thẳng bằng SVG.
 *
 * Google từng lấy từ `tech-stack-icons`, nhưng thư viện đó gói mọi icon vào một chunk
 * (khoảng 1,9 MB đã nén) cho trang đăng nhập chỉ để vẽ một logo.
 *
 * Cả hai đều vẽ trong khung 20×20 để hai nút cao bằng nhau và icon thẳng hàng.
 */
export function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M100 51.114c0-4.113-.34-7.113-1.073-10.227H51.018v18.56h28.118C78.574 64.054 75.515 71 68.71 75.668l-.095.618 15.145 11.5 1.046.1C94.45 79.169 100 66.332 100 51.114"
        fill="#4285f4"
      />
      <path
        d="M51.023 100c13.773 0 25.336-4.446 33.786-12.115l-16.1-12.218c-4.309 2.946-10.09 5-17.686 5a30.66 30.66 0 0 1-29.027-20.781l-.6.05L5.646 71.88l-.205.564c8.391 16.331 25.628 27.554 45.582 27.554"
        fill="#34a853"
      />
      <path
        d="M22 59.886a30.2 30.2 0 0 1-1.714-9.887c0-3.445.628-6.777 1.641-9.886l-.027-.668L5.955 27.308l-.523.246A49.2 49.2 0 0 0 0 49.999c0 8.055 1.982 15.668 5.44 22.446z"
        fill="#fbbc05"
      />
      <path
        d="M51.023 19.332c9.582 0 16.04 4.054 19.727 7.445L85.146 13C76.305 4.945 64.796 0 51.023 0c-19.96 0-37.19 11.223-45.582 27.554l16.5 12.56a30.77 30.77 0 0 1 29.082-20.782"
        fill="#eb4335"
      />
    </svg>
  );
}

export function FacebookIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="12" cy="12" fill="#1877F2" r="12" />
      <path
        d="M16.671 15.47 17.203 12h-3.328V9.75c0-.949.465-1.874 1.956-1.874h1.513V4.922s-1.374-.235-2.686-.235c-2.741 0-4.533 1.662-4.533 4.669V12H7.078v3.47h3.047v8.385a12.13 12.13 0 0 0 3.75 0V15.47h2.796Z"
        fill="#fff"
      />
    </svg>
  );
}
