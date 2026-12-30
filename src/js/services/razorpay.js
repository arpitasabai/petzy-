/* PETZY Razorpay Checkout Service */
import { getCurrentUser, getAuthSessionToken, establishBackendSession } from './auth.js';

let razorpayScriptPromise = null;

function loadRazorpayScript() {
  if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
    return Promise.resolve(window.Razorpay);
  }
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => {
      if (typeof window.Razorpay === 'function') {
        resolve(window.Razorpay);
      } else {
        reject(new Error('Razorpay SDK loaded but window.Razorpay is unavailable.'));
      }
    };
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error('Failed to load Razorpay Checkout SDK. Please check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return razorpayScriptPromise;
}

async function getSessionHeaders() {
  const user = getCurrentUser();
  let token = getAuthSessionToken();
  if (user && (!token || !token.includes('.'))) {
    await establishBackendSession(user);
    token = getAuthSessionToken();
  }
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

/**
 * Creates a backend Razorpay order, opens Razorpay Checkout,
 * and verifies the payment signature on the backend before resolving.
 */
export async function openRazorpayCheckout({
  amountInr,
  description = 'PETZY Payment',
  receipt = `petzy_${Date.now()}`,
  notes = {},
  prefill = {},
  onSuccess,
  onDismiss,
  onError
}) {
  try {
    const headers = await getSessionHeaders();

    const createRes = await fetch('/api/payments/razorpay/create-order', {
      method: 'POST',
      headers,
      credentials: 'same-origin',
      body: JSON.stringify({ amountInr, receipt, notes })
    });
    const orderData = await createRes.json();
    if (!createRes.ok) {
      throw new Error(orderData.error || 'Could not initialize Razorpay order.');
    }

    const RazorpayConstructor = await loadRazorpayScript();
    const user = getCurrentUser();

    const options = {
      key: orderData.keyId,
      amount: orderData.amount,
      currency: orderData.currency || 'INR',
      name: 'PETZY',
      description,
      order_id: orderData.orderId,
      prefill: {
        name: prefill.name || user?.name || '',
        email: prefill.email || user?.email || '',
        contact: prefill.contact || ''
      },
      notes,
      theme: {
        color: '#1B4332'
      },
      handler: async (response) => {
        try {
          const verifyHeaders = await getSessionHeaders();
          const verifyRes = await fetch('/api/payments/razorpay/verify', {
            method: 'POST',
            headers: verifyHeaders,
            credentials: 'same-origin',
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.verified) {
            throw new Error(verifyData.error || 'Payment verification failed.');
          }
          if (typeof onSuccess === 'function') {
            await onSuccess(verifyData, response);
          }
        } catch (err) {
          if (typeof onError === 'function') {
            onError(err);
          }
        }
      },
      modal: {
        ondismiss: () => {
          if (typeof onDismiss === 'function') {
            onDismiss();
          }
        }
      }
    };

    const rzp = new RazorpayConstructor(options);
    rzp.on('payment.failed', (resp) => {
      const msg = resp?.error?.description || 'Razorpay payment failed.';
      if (typeof onError === 'function') {
        onError(new Error(msg));
      }
    });
    rzp.open();
  } catch (err) {
    if (typeof onError === 'function') {
      onError(err);
    } else {
      throw err;
    }
  }
}
