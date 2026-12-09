import { useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { CheckCircle2, XCircle, Loader2, Package } from "lucide-react";
import { toast } from "sonner";
import API from "../routes/api";
import { useCart } from "../context/CartContext";
import { submitEsewaForm } from "../libs/payment";

interface OrderItemSummary {
  product_id: number | string;
  product_name: string;
  sku?: string;
  quantity: number;
  price: number;
}

interface OrderSummary {
  order_id: number;
  customer_name: string;
  customer_email?: string;
  customer_phone: string;
  shipping_address?: string;
  payment_method?: string;
  transaction_id?: string;
  total_amount: number;
  status: string;
  created_at: string;
  items?: OrderItemSummary[];
}

type ResultMode = "cod" | "khalti" | "esewa-success" | "esewa-failure";

function formatPaymentMethod(method?: string) {
  switch ((method || "cod").toLowerCase()) {
    case "khalti":
      return "Khalti";
    case "esewa":
      return "eSewa";
    default:
      return "Cash on Delivery";
  }
}

export default function PaymentResult({ mode }: { mode: ResultMode }) {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { clearCart } = useCart();

  const clearCartRef = useRef(clearCart);
  clearCartRef.current = clearCart;
  const hasRunRef = useRef(false);

  const stateOrder = (location.state as { order?: OrderSummary } | null)
    ?.order;

  const [loading, setLoading] = useState(mode !== "cod" || !stateOrder);
  const [verified, setVerified] = useState(mode === "cod");
  const [order, setOrder] = useState<OrderSummary | null>(stateOrder || null);
  const [errorMessage, setErrorMessage] = useState("");
  const [retrying, setRetrying] = useState<"khalti" | "esewa" | null>(null);

  useEffect(() => {
    if (hasRunRef.current) return;
    hasRunRef.current = true;

    const run = async () => {
      try {
        if (mode === "cod") {
          if (!stateOrder && orderId) {
            const res = await API.get(`/orders/${orderId}`);
            setOrder(res.data);
          }
          setVerified(true);
          return;
        }

        if (mode === "khalti") {
          const pidx = searchParams.get("pidx");
          if (!pidx) {
            setVerified(false);
            setErrorMessage("Missing Khalti payment reference (pidx).");
            return;
          }
          const res = await API.post("/payments/khalti/verify", { pidx });
          setOrder(res.data.order || null);
          if (res.data.verified) {
            setVerified(true);
            clearCartRef.current();
            toast.success("Khalti payment verified successfully!");
          } else {
            setVerified(false);
            setErrorMessage(
              `Payment status: ${res.data.status || "Not completed"}`,
            );
          }
          return;
        }

        if (mode === "esewa-success") {
          const data = searchParams.get("data");
          if (!data) {
            setVerified(false);
            setErrorMessage("Missing eSewa verification payload.");
            return;
          }
          const res = await API.post("/payments/esewa/verify", {
            data,
            orderId,
          });
          setOrder(res.data.order || null);
          if (res.data.verified) {
            setVerified(true);
            clearCartRef.current();
            toast.success("eSewa payment verified successfully!");
          } else {
            setVerified(false);
            setErrorMessage(
              `Payment status: ${res.data.status || "Not completed"}`,
            );
          }
          return;
        }

        if (mode === "esewa-failure") {
          setVerified(false);
          setErrorMessage("Your eSewa payment was cancelled or failed.");
          if (orderId) {
            const res = await API.get(`/orders/${orderId}`);
            setOrder(res.data);
          }
        }
      } catch (err: unknown) {
        const message =
          (
            err as {
              response?: { data?: { error?: string } };
              message?: string;
            }
          )?.response?.data?.error ||
          (err as { message?: string })?.message ||
          "Could not verify payment.";
        setVerified(false);
        setErrorMessage(message);
      } finally {
        setLoading(false);
      }
    };

    run();
  }, [mode, orderId, searchParams, stateOrder]);

  const handleRetry = async (gateway: "khalti" | "esewa") => {
    if (!order?.order_id) return;
    setRetrying(gateway);
    try {
      if (gateway === "khalti") {
        const res = await API.post(`/payments/khalti/retry/${order.order_id}`);
        window.location.href = res.data.payment_url;
        return;
      }
      const res = await API.post(`/payments/esewa/retry/${order.order_id}`);
      submitEsewaForm(res.data.formUrl, res.data.formData);
    } catch (err: unknown) {
      const message =
        (
          err as {
            response?: { data?: { error?: string } };
            message?: string;
          }
        )?.response?.data?.error || "Failed to retry payment.";
      toast.error(message);
      setRetrying(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white shadow-xl rounded-2xl p-8 text-center max-w-md w-full">
          <Loader2 className="h-12 w-12 text-yellow-500 animate-spin mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-800">
            Verifying your payment...
          </h2>
          <p className="text-sm text-gray-500 mt-2">
            Please wait while we confirm your transaction.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[75vh] bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg p-8">
        <div className="text-center border-b pb-6 mb-6">
          {verified ? (
            <>
              <CheckCircle2 className="h-16 w-16 text-green-600 mx-auto mb-4" />
              <h1 className="text-3xl font-bold text-gray-900">
                {mode === "cod"
                  ? "Order Placed Successfully!"
                  : "Payment Confirmed!"}
              </h1>
              <p className="text-gray-600 mt-2 text-sm">
                {mode === "cod"
                  ? "Thank you for your order. You can pay upon delivery."
                  : "Thank you! Your online payment has been verified."}
              </p>
            </>
          ) : (
            <>
              <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
              <h1 className="text-3xl font-bold text-gray-900">
                Payment Not Completed
              </h1>
              <p className="text-red-600 mt-2 text-sm">
                {errorMessage || "Your payment could not be completed."}
              </p>
            </>
          )}
        </div>

        {order && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl text-sm">
              <div>
                <p className="text-gray-500">Order ID</p>
                <p className="font-semibold text-gray-900">#{order.order_id}</p>
              </div>
              <div>
                <p className="text-gray-500">Payment Method</p>
                <p className="font-semibold text-gray-900">
                  {formatPaymentMethod(order.payment_method)} (
                  {order.status.toUpperCase()})
                </p>
              </div>
              <div>
                <p className="text-gray-500">Customer Name</p>
                <p className="font-semibold text-gray-900">
                  {order.customer_name}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Phone</p>
                <p className="font-semibold text-gray-900">
                  {order.customer_phone}
                </p>
              </div>
              {order.customer_email && (
                <div>
                  <p className="text-gray-500">Email</p>
                  <p className="font-semibold text-gray-900">
                    {order.customer_email}
                  </p>
                </div>
              )}
              {order.shipping_address && (
                <div>
                  <p className="text-gray-500">Shipping Address</p>
                  <p className="font-semibold text-gray-900">
                    {order.shipping_address}
                  </p>
                </div>
              )}
              {order.transaction_id && (
                <div className="sm:col-span-2">
                  <p className="text-gray-500">Transaction Reference</p>
                  <p className="font-mono text-xs text-gray-800">
                    {order.transaction_id}
                  </p>
                </div>
              )}
            </div>

            {order.items && order.items.length > 0 && (
              <div>
                <h2 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Package className="h-4 w-4 text-yellow-600" />
                  Order Items
                </h2>
                <div className="border rounded-xl divide-y">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center p-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {item.product_name}
                        </p>
                        <p className="text-gray-500">Qty: {item.quantity}</p>
                      </div>
                      <p className="font-semibold">
                        Rs {(item.price * item.quantity).toLocaleString()}
                      </p>
                    </div>
                  ))}
                  <div className="flex justify-between items-center p-3 bg-gray-50 font-bold">
                    <span>Total</span>
                    <span className="text-yellow-600">
                      Rs {Number(order.total_amount).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {!verified && order.status !== "paid" && (
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => handleRetry("khalti")}
                  disabled={retrying !== null}
                  className="flex-1 py-3 px-4 rounded-xl bg-purple-600 text-white font-semibold hover:bg-purple-700 disabled:opacity-60"
                >
                  {retrying === "khalti"
                    ? "Redirecting..."
                    : "Retry with Khalti"}
                </button>
                <button
                  onClick={() => handleRetry("esewa")}
                  disabled={retrying !== null}
                  className="flex-1 py-3 px-4 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-60"
                >
                  {retrying === "esewa"
                    ? "Redirecting..."
                    : "Retry with eSewa"}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <Link
            to="/shops"
            className="flex-1 text-center bg-gold-gradient text-white font-semibold py-3 rounded-xl hover:opacity-90 transition"
          >
            Continue Shopping
          </Link>
          <Link
            to="/"
            className="flex-1 text-center border border-gray-300 text-gray-700 font-semibold py-3 rounded-xl hover:bg-gray-50 transition"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

