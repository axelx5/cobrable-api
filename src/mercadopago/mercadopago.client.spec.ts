import { MercadoPagoClient } from './mercadopago.client';

const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('MercadoPagoClient', () => {
  let client: MercadoPagoClient;
  const accessToken = 'test-access-token';

  beforeEach(() => {
    client = new MercadoPagoClient(accessToken);
    mockFetch.mockReset();
  });

  it('should be defined', () => {
    expect(client).toBeDefined();
  });

  describe('getPayment', () => {
    it('should call the correct endpoint with authorization header', async () => {
      const mockPayment = { id: '123', status: 'approved' };
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockPayment),
      });

      const result = await client.getPayment('123');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/v1/payments/123',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );
      expect(result).toEqual(mockPayment);
    });
  });

  describe('getPreapproval', () => {
    it('should call the correct endpoint', async () => {
      const mockPreapproval = { id: '456', status: 'authorized' };
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockPreapproval),
      });

      const result = await client.getPreapproval('456');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/preapproval/456',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );
      expect(result).toEqual(mockPreapproval);
    });
  });

  describe('getAuthorizedPayment', () => {
    it('should call the correct endpoint', async () => {
      const mockAuthPayment = { id: '789', status: 'approved' };
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockAuthPayment),
      });

      const result = await client.getAuthorizedPayment('789');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/authorized_payments/789',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );
      expect(result).toEqual(mockAuthPayment);
    });
  });

  describe('getPreapprovalPlan', () => {
    it('should call the correct endpoint', async () => {
      const mockPlan = { id: 'plan-1', status: 'active' };
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockPlan),
      });

      const result = await client.getPreapprovalPlan('plan-1');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/preapproval_plan/plan-1',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );
      expect(result).toEqual(mockPlan);
    });
  });

  describe('getOrder', () => {
    it('should call the correct endpoint', async () => {
      const mockOrder = { id: 'order-1', status: 'opened' };
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockOrder),
      });

      const result = await client.getOrder('order-1');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/merchant_orders/order-1',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );
      expect(result).toEqual(mockOrder);
    });
  });

  describe('getClaim', () => {
    it('should call the correct endpoint', async () => {
      const mockClaim = { id: 'claim-1', status: 'open' };
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockClaim),
      });

      const result = await client.getClaim('claim-1');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/post-purchase/v1/claims/claim-1',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );
      expect(result).toEqual(mockClaim);
    });
  });

  describe('getChargeback', () => {
    it('should call the correct endpoint', async () => {
      const mockChargeback = { id: 'cb-1', status: 'open' };
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockChargeback),
      });

      const result = await client.getChargeback('cb-1');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/v1/chargebacks/cb-1',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );
      expect(result).toEqual(mockChargeback);
    });
  });

  describe('error handling', () => {
    it('should throw error when API returns non-ok response', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        text: () => Promise.resolve('{"error": "not found"}'),
      });

      await expect(client.getPayment('invalid-id')).rejects.toThrow(
        'MercadoPago API error (404): {"error": "not found"}',
      );
    });

    it('should throw error on network failure', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      await expect(client.getPayment('123')).rejects.toThrow('Network error');
    });
  });
});
