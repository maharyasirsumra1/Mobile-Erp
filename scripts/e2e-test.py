#!/usr/bin/env python3
"""
Complete End-to-End Test for Mobile Shop ERP
Tests the full flow: Product → Purchase → Customer → Cash Sale → Installment Sale → Payment → Reports
"""
import requests
import json
from datetime import datetime, timedelta

BASE = 'http://localhost:3000/api'
PASS = 0
FAIL = 0

def test(name, condition, detail=''):
    global PASS, FAIL
    if condition:
        print(f'  ✓ {name}')
        PASS += 1
    else:
        print(f'  ✗ {name} — {detail}')
        FAIL += 1

def post(endpoint, data):
    try:
        r = requests.post(f'{BASE}{endpoint}', json=data, timeout=10)
        return r.status_code, r.json() if r.headers.get('content-type','').startswith('application/json') else {}
    except Exception as e:
        return 0, {'error': str(e)}

def get(endpoint):
    try:
        r = requests.get(f'{BASE}{endpoint}', timeout=10)
        return r.status_code, r.json() if r.headers.get('content-type','').startswith('application/json') else {}
    except Exception as e:
        return 0, {'error': str(e)}

print('=' * 60)
print('COMPLETE END-TO-END TEST')
print('=' * 60)

# ===== STEP 1: Create Product =====
print('\n--- STEP 1: Create Product ---')
code, data = post('/products', {
    'name': 'Samsung Galaxy A15', 'productType': 'MOBILE',
    'brand': 'Samsung', 'model': 'A15', 'variant': '4GB/128GB',
    'purchasePrice': 50000, 'retailPrice': 55000,
    'categoryId': '', 'sku': '', 'minStock': 5
})
test('Product created', code == 200 and data.get('product', {}).get('id'), f'code={code}')
product_id = data.get('product', {}).get('id', '')
test('Product categoryId is null (not empty string)', data.get('product', {}).get('categoryId') is None)

# ===== STEP 2: Create Supplier (if none) =====
print('\n--- STEP 2: Get Supplier ---')
code, data = get('/suppliers')
suppliers = data.get('suppliers', [])
test('Suppliers exist', len(suppliers) > 0, f'count={len(suppliers)}')
supplier_id = suppliers[0]['id'] if suppliers else ''

# ===== STEP 3: Create Purchase (adds stock) =====
print('\n--- STEP 3: Create Purchase ---')
code, data = post('/purchases', {
    'supplierId': supplier_id,
    'date': datetime.now().isoformat(),
    'paymentType': 'CASH',
    'paidAmount': 50000,
    'paymentMethod': 'CASH',
    'items': [{
        'isImeiTracked': False,
        'productId': product_id,
        'productName': 'Samsung Galaxy A15',
        'quantity': 10,
        'purchasePrice': 50000,
        'sellingPrice': 55000,
    }]
})
test('Purchase created', code == 200, f'code={code}, body={data}')
purchase_invoice = data.get('invoiceNumber', '')

# ===== STEP 4: Verify stock updated =====
print('\n--- STEP 4: Verify Stock Updated ---')
code, data = get('/products')
products = data.get('products', [])
prod = next((p for p in products if p['id'] == product_id), None)
test('Product stock = 10', prod and prod.get('quantity') == 10, f'qty={prod.get("quantity") if prod else "N/A"}')

code, data = get('/mobiles')
bulk = data.get('bulkMobiles', [])
test('Bulk mobile in stock', len(bulk) > 0, f'count={len(bulk)}')
test('Bulk mobile qty = 10', bulk and bulk[0].get('quantity') == 10, f'qty={bulk[0].get("quantity") if bulk else "N/A"}')

# ===== STEP 5: Create Customer =====
print('\n--- STEP 5: Create Customer ---')
code, data = post('/customers', {
    'name': 'Ahmed Khan', 'phone': '0300-1234567',
    'cnic': '35202-1234567-1', 'address': 'House 123, Gulberg, Lahore',
    'customerType': 'INSTALLMENT'
})
test('Customer created', code == 200 and data.get('customer', {}).get('id'), f'code={code}')
customer_id = data.get('customer', {}).get('id', '')
test('Customer phone saved', data.get('customer', {}).get('phone') == '0300-1234567')
test('Customer CNIC saved', data.get('customer', {}).get('cnic') == '35202-1234567-1')

# ===== STEP 6: Cash Sale =====
print('\n--- STEP 6: Cash Sale ---')
code, data = post('/sales', {
    'customerId': customer_id,
    'customerName': 'Ahmed Khan',
    'customerPhone': '0300-1234567',
    'items': [{
        'productId': product_id,
        'itemName': 'Samsung Galaxy A15',
        'imei': '3520990017614801',
        'quantity': 1,
        'unitPrice': 55000,
        'discount': 0,
        'tax': 0,
        'costPrice': 50000,
        'isImeiTracked': True,
    }],
    'discount': 0, 'tax': 0, 'serviceCharges': 0, 'deliveryCharges': 0, 'otherCharges': 0,
    'saleType': 'CASH', 'paymentMethod': 'CASH',
    'paidAmount': 55000,
})
test('Cash sale created', code == 200, f'code={code}, body={data}')
sale_invoice = data.get('invoiceNumber', '')

# ===== STEP 7: Verify sale in history =====
print('\n--- STEP 7: Verify Sale History ---')
code, data = get('/sales?limit=20')
sales = data.get('sales', [])
test('Sale in history', len(sales) > 0, f'count={len(sales)}')
sale = sales[0] if sales else {}
test('Sale has IMEI', sale.get('items', [{}])[0].get('imei') == '3520990017614801', f'imei={sale.get("items",[{}])[0].get("imei","") if sale else ""}')
test('Sale has customer name', sale.get('customerName') == 'Ahmed Khan')

# ===== STEP 8: Installment Sale =====
print('\n--- STEP 8: Installment Sale ---')
code, data = post('/sales', {
    'customerId': customer_id,
    'customerName': 'Ahmed Khan',
    'customerPhone': '0300-1234567',
    'customerCnic': '35202-1234567-1',
    'customerAddress': 'House 123, Gulberg, Lahore',
    'items': [{
        'productId': product_id,
        'itemName': 'Samsung Galaxy A15',
        'imei': '3520990017614802',
        'quantity': 1,
        'unitPrice': 55000,
        'discount': 0,
        'tax': 0,
        'costPrice': 50000,
        'isImeiTracked': True,
    }],
    'discount': 0, 'tax': 0, 'serviceCharges': 0, 'deliveryCharges': 0, 'otherCharges': 0,
    'saleType': 'INSTALLMENT', 'paymentMethod': 'CASH',
    'paidAmount': 10000,
    'installmentData': {
        'advancePayment': 10000,
        'installmentAmount': 0,
        'frequency': 'MONTHLY',
        'numberOfInstallments': 6,
        'startDate': datetime.now().isoformat().split('T')[0],
        'autoCalculate': True,
    }
})
test('Installment sale created', code == 200, f'code={code}')
installment_sale_invoice = data.get('invoiceNumber', '')

# ===== STEP 9: Verify installment contract =====
print('\n--- STEP 9: Verify Installment Contract ---')
code, data = get('/installments')
contracts = data.get('contracts', [])
test('Contract exists', len(contracts) > 0, f'count={len(contracts)}')
contract = contracts[0] if contracts else {}
test('Contract has IMEI', contract.get('imei') == '3520990017614802', f'imei={contract.get("imei","")}')
test('Contract total > 0', contract.get('totalAmount', 0) > 0, f'total={contract.get("totalAmount")}')
test('Contract has schedule', len(contract.get('schedule', [])) == 6, f'schedule_count={len(contract.get("schedule",[]))}')

# Verify schedule dates are different
schedule = contract.get('schedule', [])
if schedule:
    dates = [s.get('dueDate') for s in schedule]
    test('Schedule dates are different', len(set(dates)) == len(dates), f'dates={dates[:3]}')
    
    # Verify schedule amounts are rounded
    amounts = [s.get('amount') for s in schedule]
    test('Schedule amounts rounded', all(round(a, 2) == a for a in amounts), f'amounts={amounts[:3]}')
    
    # Verify sum of schedule amounts + advance = total
    schedule_sum = sum(amounts)
    expected_total = schedule_sum + contract.get('advancePayment', 0)
    test('Schedule sum + advance = total', abs(expected_total - contract.get('totalAmount', 0)) < 0.01,
         f'sum={schedule_sum}, advance={contract.get("advancePayment")}, expected={expected_total}, actual={contract.get("totalAmount")}')

# ===== STEP 10: Collect Installment Payment =====
print('\n--- STEP 10: Collect Installment Payment ---')
contract_id = contract.get('id', '')
schedule_id = schedule[0].get('id', '') if schedule else ''
code, data = post(f'/installments/{contract_id}/payments', {
    'amount': schedule[0].get('amount', 0) if schedule else 0,
    'scheduleId': schedule_id,
    'paymentMethod': 'CASH',
    'lateFee': 0,
})
test('Payment collected', code == 200, f'code={code}')
test('Schedule marked as PAID', data.get('updatedSchedules', [{}])[0].get('status') == 'PAID',
     f'status={data.get("updatedSchedules",[{}])[0].get("status","") if data.get("updatedSchedules") else ""}')

# ===== STEP 11: Verify contract remaining updated =====
print('\n--- STEP 11: Verify Contract After Payment ---')
code, data = get('/installments')
contracts = data.get('contracts', [])
contract = contracts[0] if contracts else {}
schedule = contract.get('schedule', [])
paid_count = sum(1 for s in schedule if s.get('status') == 'PAID')
test('1 installment paid', paid_count == 1, f'paid_count={paid_count}')
unpaid_count = sum(1 for s in schedule if s.get('status') != 'PAID')
test('5 installments unpaid', unpaid_count == 5, f'unpaid_count={unpaid_count}')
test('Contract remaining decreased', contract.get('remainingAmount', 0) < contract.get('totalAmount', 0),
     f'remaining={contract.get("remainingAmount")}, total={contract.get("totalAmount")}')

# ===== STEP 12: Create Expense =====
print('\n--- STEP 12: Create Expense ---')
code, data = get('/settings')
expense_cats = data.get('expenseCategories', [])
cat_id = expense_cats[0]['id'] if expense_cats else ''
code, data = post('/expenses', {
    'categoryId': cat_id, 'amount': 5000,
    'date': datetime.now().isoformat().split('T')[0],
    'paymentMethod': 'CASH', 'description': 'Test expense'
})
test('Expense created', code == 200, f'code={code}')

# ===== STEP 13: Verify Dashboard =====
print('\n--- STEP 13: Verify Dashboard ---')
code, data = get('/dashboard')
f = data.get('financial', {})
test('Dashboard loads', code == 200)
test('Today sales > 0', f.get('todaySales', 0) > 0, f'sales={f.get("todaySales")}')
test('Today expenses > 0', f.get('todayExpenses', 0) > 0, f'expenses={f.get("todayExpenses")}')
test('Cash account updated', f.get('cashInHand', 0) != 50000, f'cash={f.get("cashInHand")}')

# ===== STEP 14: Verify Reports =====
print('\n--- STEP 14: Verify Reports ---')
for rtype in ['profit-loss', 'sales', 'purchases', 'stock', 'installments', 'expenses']:
    code, data = get(f'/reports?type={rtype}')
    test(f'Report {rtype} loads', code == 200, f'code={code}')

code, data = get('/reports?type=profit-loss')
test('P&L total sales > 0', data.get('totalSales', 0) > 0, f'sales={data.get("totalSales")}')

code, data = get('/reports?type=installments')
summary = data.get('summary', {})
test('Installment report has contracts', summary.get('count', 0) > 0, f'count={summary.get("count")}')

# ===== STEP 15: Verify Cash Account =====
print('\n--- STEP 15: Verify Cash Account Integration ---')
code, data = get('/cash-accounts')
accounts = data.get('accounts', [])
cash = next((a for a in accounts if a['accountType'] == 'CASH'), {})
# Expected: opening 50000 - purchase 50000 + cash_sale 55000 + installment_advance 10000 + installment_payment - expense 5000
expected_cash = 50000 - 50000 + 55000 + 10000 + (schedule[0].get('amount', 0) if schedule else 0) - 5000
test('Cash account updated correctly', abs(cash.get('currentBalance', 0) - expected_cash) < 1,
     f'expected={expected_cash}, actual={cash.get("currentBalance")}')

# ===== SUMMARY =====
print('\n' + '=' * 60)
print(f'RESULTS: {PASS} passed, {FAIL} failed')
print('=' * 60)
if FAIL > 0:
    print('\n⚠ Some tests failed. See details above.')
else:
    print('\n✓ ALL TESTS PASSED! System is fully integrated and working.')

exit(0 if FAIL == 0 else 1)
