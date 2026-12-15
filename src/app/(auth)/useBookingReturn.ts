import { useSearchParams } from "next/navigation";

export function useBookingReturn() {
  const params = useSearchParams();
  if (params.get("from") === "planner")
    return { destination: "/ai-planner?resume=1", suffix: "?from=planner" };
  const id = params.get("trip");
  const quantity = Number(params.get("travelers"));
  if (
    !id ||
    !/^[a-f0-9]{24}$/i.test(id) ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1
  ) {
    return { destination: "/user/dashboard", suffix: "" };
  }
  return {
    destination: `/destinations/${id}?travelers=${quantity}#booking`,
    suffix: `?trip=${id}&travelers=${quantity}`,
  };
}
