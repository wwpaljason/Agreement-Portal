"use client";

import { useRef } from "react";
import { F } from "@/lib/templates/invoice";
import { ModeProvider, useEditor } from "../editor-context";
import { Fill } from "../tenancy/fields";
import { useFitInputs } from "../tenancy/fit-input";
import "../tenancy/tenancy.css";
import { Amount, Block, Head, Lab, Line, MoneyDoc, Notes } from "./bits";
import "./money.css";

function Item({ name, amountId }: { name: string; amountId: string }) {
  return (
    <tr>
      <td>
        <span className="item-name">{name}</span>
      </td>
      <td className="num">
        <Amount id={amountId} />
      </td>
    </tr>
  );
}

function OtherItem({ descId, amountId }: { descId: string; amountId: string }) {
  return (
    <tr>
      <td>
        <div className="cell-fill">
          <span className="item-name">其他 Other</span>
          <Fill id={descId} width="grow" />
        </div>
      </td>
      <td className="num">
        <Amount id={amountId} />
      </td>
    </tr>
  );
}

export function InvoiceDocument({ mode }: { mode: "edit" | "print" }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { values } = useEditor();
  useFitInputs(rootRef, values);

  return (
    <ModeProvider mode={mode}>
      <MoneyDoc rootRef={rootRef}>
        <Head zh="發票" en="INVOICE">
          <div className="meta">
            <Line zh="編號" en="Ref." id={F.refNo} />
            <Line zh="發票編號" en="Invoice no." id={F.invoiceNo} />
            <Line zh="日期" en="Date" id={F.invoiceDate} />
          </div>
        </Head>

        <p className="lead">
          <span className="zh">請支付下列有關租約的款項。</span>
          <span className="en"> Please pay the following sums due under the tenancy.</span>
        </p>

        <div className="pair">
          <Block zh="致" en="Bill to">
            <Line zh="租客" en="Tenant" id={F.tenantName} />
            <Line zh="地址" en="Address" id={F.tenantAddress} />
            <Line zh="電話" en="Tel" id={F.tenantTel} />
          </Block>
          <Block zh="由" en="From">
            <Line zh="業主" en="Landlord" id={F.landlordName} />
            <Line zh="地址" en="Address" id={F.landlordAddress} />
            <Line zh="電話" en="Tel" id={F.landlordTel} />
          </Block>
        </div>

        <Block zh="物業" en="Premises">
          <Line zh="地址" en="Address" id={F.premisesAddress} />
          <div className="line">
            <Lab zh="租期" en="Term" />
            <Fill id={F.termFrom} width="lg" />
            <span className="to">至 to</span>
            <Fill id={F.termTo} width="lg" />
          </div>
          <Line zh="每月租金" en="Monthly rent" id={F.monthlyRent} width="lg" />
        </Block>

        <Block zh="收費" en="Sums">
          <table className="lines">
            <thead>
              <tr>
                <th>項目 Description</th>
                <th className="num">金額 Amount</th>
              </tr>
            </thead>
            <tbody>
              <Item name="保證金 Security deposit" amountId={F.itemDeposit} />
              <Item name="上期租金 Rent in advance" amountId={F.itemRent} />
              <Item name="印花稅（租客部分） Stamp duty, tenant's share" amountId={F.itemStamp} />
              <Item name="代理佣金 Agency commission" amountId={F.itemCommission} />
              <OtherItem descId={F.itemOther1Desc} amountId={F.itemOther1Amt} />
              <OtherItem descId={F.itemOther2Desc} amountId={F.itemOther2Amt} />
              <tr className="total">
                <td>合計 Total</td>
                <td className="num">
                  <Amount id={F.total} />
                </td>
              </tr>
            </tbody>
          </table>
        </Block>

        <Block zh="付款資料" en="Payment">
          <div className="pay-grid">
            <Line zh="銀行" en="Bank" id={F.bankName} />
            <Line zh="戶口名稱" en="Account name" id={F.accountName} />
            <Line zh="戶口號碼" en="Account no." id={F.accountNo} />
            <Line zh="收款人" en="Payee" id={F.payee} />
          </div>
          <Line zh="付款日期" en="Due date" id={F.dueDate} width="lg" />
        </Block>

        <Block zh="備註" en="Remarks">
          <Notes id={F.remarks} />
        </Block>

        <div className="signs">
          <div>
            <Line zh="開單人" en="Issued by" id={F.issuedBy} />
            <div className="sign-rule" />
            <div className="sign-cap">簽署 Signature</div>
          </div>
          <div>
            <div className="sign-rule" />
            <div className="sign-cap">業主簽署 Landlord signature</div>
          </div>
        </div>
      </MoneyDoc>
    </ModeProvider>
  );
}
