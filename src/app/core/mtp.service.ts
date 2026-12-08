import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { ConfigService } from './config.service';
import { SessionService } from './session.service';

/** Every MTP (product 125) endpoint used by the portal, with the same payload shapes as the B2B portal. */
@Injectable({ providedIn: 'root' })
export class MtpService {
  constructor(private api: ApiService, private cfg: ConfigService, private s: SessionService) {}
  private get c() { return this.s.ctx; }

  // ── dropdowns ──
  planTypes() { return this.api.post('common', 'master/getbyitemvalue', { InsuranceId: this.c.insuranceId, ItemType: 'Motor Plan type' }); }
  bodyTypes() { return this.api.post('common', 'master/dropdown/induvidual/bodytype', { InsuranceId: this.c.insuranceId, BranchCode: this.c.branchCode }); }
  makes() { return this.api.post('common', 'master/dropdown/motormake', { InsuranceId: this.c.insuranceId, BranchCode: this.c.branchCode, BodyId: null }); }
  models(makeId: string) { return this.api.post('common', 'master/dropdown/motormakemodel', { InsuranceId: this.c.insuranceId, BranchCode: this.c.branchCode, BodyId: null, MakeId: makeId }); }
  titles() { return this.api.post('common', 'dropdown/title', { InsuranceId: this.c.insuranceId, BranchCode: this.c.branchCode }); }
  mobileCodes() { return this.api.post('common', 'dropdown/mobilecodes', { InsuranceId: this.c.insuranceId }); }
  idTypes(customerType: string) { return this.api.post('common', 'dropdown/policyholderidtype', { InsuranceId: this.c.insuranceId, BranchCode: this.c.branchCode, PolicyTypeId: customerType }); }
  businessTypes() { return this.api.post('common', 'dropdown/businesstype', { InsuranceId: this.c.insuranceId, BranchCode: this.c.branchCode }); }
  genders() { return this.api.post('common', 'dropdown/policyholdergender', { InsuranceId: this.c.insuranceId, BranchCode: this.c.branchCode }); }
  countries() { return this.api.post('common', 'master/dropdown/country', { InsuranceId: this.c.insuranceId, BranchCode: this.c.branchCode }); }
  occupations() { return this.api.post('common', 'master/dropdown/occupation', { InsuranceId: this.c.insuranceId, BranchCode: this.c.branchCode }); }
  regions(country: string) { return this.api.post('common', 'master/dropdown/region', { CountryId: country }); }
  cities(country: string, region: string) { return this.api.post('common', 'master/dropdown/regionstate', { CountryId: country, RegionCode: region }); }
  rmCodes() { return this.api.post('admin', 'api/v1/uploaddoc/ac-executive-master/dropDown', { CompanyId: this.c.insuranceId, BranchCode: this.c.branchCode }); }
  paymentTypes() {
    return this.api.post('common', 'master/dropdown/paymenttypes', {
      BranchCode: this.c.branchCode, InsuranceId: this.c.insuranceId, UserType: this.c.userType, SubUserType: 'b2c', ProductId: this.cfg.cfg.ProductId,
    });
  }
  payees() { return this.api.post('common', 'master/getbyitemvalue', { InsuranceId: this.c.insuranceId, ItemType: 'INSURANCE_PAYMENT' }); }

  // ── risk page ──
  validateVrn(numberPlate: string, assessmentType: string) { return this.api.post('common', 'api/mtp/validate-vrn', { numberPlate, assessmentType }); }
  saveCustomer(p: any) { return this.api.post('common', 'api/savecustomerdetails', p); }
  getCustomer(ref: string) { return this.api.post('common', 'api/getcustomerdetails', { CustomerReferenceNo: ref }); }
  saveMotor(p: any) { return this.api.post('motor', 'api/savemotordetails', p); }
  getMotor(ref: string) { return this.api.post('motor', 'api/getmotordetails', { RequestReferenceNo: ref, Idnumber: null, Vehicleid: '1' }); }
  calc(p: any) { return this.api.post('common', 'calculator/calc', p); }
  viewCalc(ref: string) { return this.api.post('common', 'api/view/calc', { ProductId: this.cfg.cfg.ProductId, RequestReferenceNo: ref, InsuranceId: this.c.insuranceId }); }
  updateFactorRate(p: any) { return this.api.post('common', 'api/updatefactorrate', p); }
  buyPolicy(p: any) { return this.api.post('common', 'quote/buypolicy', p); }

  // ── premium / policy ──
  viewQuote(quoteNo: string) { return this.api.post('common', 'quote/viewquotedetails', { QuoteNo: quoteNo }); }

  // ── documents ──
  locationWise(quoteNo: string) { return this.api.post('common', 'document/getlocationwisesrisk', { QuoteNo: quoteNo, InsuranceId: this.c.insuranceId }); }
  docTypes(quoteNo: string, sectionId: string) { return this.api.post('common', 'document/dropdown/doctypes', { InsuranceId: this.c.insuranceId, ProductId: this.cfg.cfg.ProductId, QuoteNo: quoteNo, SectionId: sectionId }); }
  docList(quoteNo: string) { return this.api.post('common', 'document/getdoclist', { QuoteNo: quoteNo }); }
  docUpload(req: any, file: File) { return this.api.upload('document/upload', req, file); }
  docDelete(id: any, quoteNo: string, uniqueId: any) { return this.api.post('common', 'document/delete', { Id: id, QuoteNo: quoteNo, UniqueId: uniqueId }); }
  docOriginal(id: any, quoteNo: string, uniqueId: any) { return this.api.post('common', 'document/getoriginalimage', { Id: id, QuoteNo: quoteNo, UniqueId: uniqueId }); }

  // ── payment ──
  makePayment(quoteNo: string, premium: any) {
    return this.api.post('common', 'payment/makepayment', {
      CreatedBy: this.c.loginId, EmiYn: 'N', InstallmentMonth: '0', InstallmentPeriod: '0', InsuranceId: this.c.insuranceId,
      Premium: premium, QuoteNo: quoteNo, Remarks: 'None', SubUserType: 'b2c', UserType: this.c.userType,
    });
  }
  insertPayment(p: any) { return this.api.post('common', 'payment/insertpaymentdetails', p); }
  orderStatus(quoteNo: string) { return this.api.post('common', `selcom/v1/checkout/order-status/${quoteNo}`, { InsuranceId: this.c.insuranceId }); }
  createOrder(merchantRef: string) { return this.api.post('common', `selcom/v1/checkout/create-order-minim/${merchantRef}`, { InsuranceId: this.c.insuranceId }); }
  pushTira(quoteNo: string) { return this.api.post('common', 'payment/pushtira', { QuoteNo: quoteNo }); }
  getTira(quoteNo: string) { return this.api.get('common', `payment/gettira/${quoteNo}`); }

  // ── policy documents ──
  policyForm(quoteNo: string) { return this.api.post('common', 'pdf/policyform', { QuoteNo: quoteNo }); }
  taxInvoice(quoteNo: string) { return this.api.get('common', `pdf/taxInvoice?quoteNo=${quoteNo}`); }
  creditNote(quoteNo: string) { return this.api.get('common', `pdf/creditNote?quoteNo=${quoteNo}`); }
  sticker(quoteNo: string) { return this.api.get('common', `v1/mtp/download-sticker/${quoteNo}`); }

  // ── member records ──
  brokerUsers() {
    const c = this.c;
    return this.api.post('common', 'api/brokeruserdropdown', {
      ProductId: this.cfg.cfg.ProductId, InsuranceId: c.insuranceId, LoginId: c.loginId, ApplicationId: '1', UserType: c.userType, BranchCode: c.branchCode,
    });
  }
  existingQuotes(limit = 0, loginId?: string) {
    const c = this.c;
    return this.api.post('common', 'api/existingquotedetails', {
      BrokerBranchCode: c.brokerBranchCode, BranchCode: c.branchCode, InsuranceId: c.insuranceId, LoginId: loginId ?? c.loginId,
      ApplicationId: '1', UserType: c.userType, SubUserType: null, SourceType: '', BdmCode: null,
      ProductId: this.cfg.cfg.ProductId, Limit: limit, Offset: 60,
    });
  }
  activePolicies(limit = 0, loginId?: string) {
    const c = this.c;
    return this.api.post('common', 'api/portfolio/active', {
      BrokerBranchCode: c.brokerBranchCode, BranchCode: c.branchCode, InsuranceId: c.insuranceId, LoginId: loginId ?? c.loginId,
      ApplicationId: '1', UserType: c.userType, SubUserType: null, SourceType: '', BdmCode: null,
      ProductId: this.cfg.cfg.ProductId, Limit: limit, Offset: 60,
    });
  }
}
