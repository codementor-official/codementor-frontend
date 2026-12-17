import type { FunctionSignature, TestCase, TypeIR } from "./types";

type Parameter = FunctionSignature["parameters"][number];

export interface RemapResult {
  testCases: TestCase[];
  /** Tên các tham số mà giá trị trong test case đã bị đặt lại (đổi kiểu, hoặc mới thêm). */
  reset: string[];
}

const sameType = (a: TypeIR, b: TypeIR) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Đổi chữ ký thì cột `args` của mọi test case phải đổi theo, không thì giá trị lệch sang tham
 * số khác (xoá tham số đầu → mọi giá trị dịch trái) và gửi duyệt bị 422 mà form không chỉ ra
 * chỗ nào sai.
 *
 * Nhận diện theo identity của object tham số: nút thêm/xoá/sửa của `SignatureCard` giữ nguyên
 * object của những tham số không đụng tới.
 * - thêm (ở cuối): thêm cột giá trị mặc định của kiểu mới;
 * - xoá: bỏ đúng cột đó;
 * - đổi kiểu: đặt lại cột về mặc định của kiểu mới; chỉ đổi tên thì giữ giá trị.
 */
export function remapTestCaseArgs(
  before: Parameter[],
  after: Parameter[],
  testCases: TestCase[],
  defaultOf: (type: TypeIR) => unknown,
): RemapResult {
  const reset: string[] = [];
  let columns: (number | null)[] = before.map((_, index) => index); // cột nguồn của từng tham số mới

  if (after.length < before.length) {
    const removed = before.findIndex((parameter, index) => after[index] !== parameter);
    const dropped = removed === -1 ? before.length - 1 : removed;
    columns = before.map((_, index) => index).filter((index) => index !== dropped);
  } else if (after.length > before.length) {
    columns = [...before.map((_, index) => index), ...after.slice(before.length).map(() => null)];
  }

  const next = testCases.map((testCase) => {
    if (testCase.args === undefined) return testCase;
    const args = after.map((parameter, index) => {
      const source = columns[index];
      const sourceParameter = source === null || source === undefined ? undefined : before[source];
      if (source === null || source === undefined || !sourceParameter) {
        if (!reset.includes(parameter.name)) reset.push(parameter.name);
        return defaultOf(parameter.type);
      }
      if (!sameType(sourceParameter.type, parameter.type)) {
        if (!reset.includes(parameter.name)) reset.push(parameter.name);
        return defaultOf(parameter.type);
      }
      return testCase.args?.[source] ?? defaultOf(parameter.type);
    });
    return { ...testCase, args };
  });
  return { testCases: next, reset };
}
