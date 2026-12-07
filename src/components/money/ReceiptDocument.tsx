"use client";

import { useRef, type ReactNode } from "react";
import { F, S } from "@/lib/templates/receipt";
import { ModeProvider, useEditor } from "../editor-context";
import { Fill } from "../tenancy/fields";
import { useFitInputs } from "../tenancy/fit-input";
import "../tenancy/tenancy.css";
import { Amount, Block, Head, Lab, Line, MoneyDoc, Notes, Tick } from "./bits";
import "./money.css";

function Item({ tick, name, extra, amountId }: { tick: string; name: string; extra?: ReactNode; amountId: string }) {
  return (
    <tr>
      <td>
        <div className="cell-fill">
          <Tick id={tick}>{name}</Tick>
          {extra}
        </div>
      </td>
      <td className="num">
        <Amount id={amountId} />
      </td>
    </tr>
  );
}

export function ReceiptDocument({ mode }: { mode: "edit" | "print" }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { values, strikes } = useEditor();
  useFitInputs(rootRef, { values, strikes });

  return (
    <ModeProvider mode={mode}>
      <MoneyDoc rootRef={rootRef}>
        <Head zh="收據" en="RECEIPT">
          <div className="meta">
            <Line zh="編號" en="Ref." id={F.refNo} />
            <Line zh="收據編號" en="Receipt no." id={F.receiptNo} />
            <Line zh="日期" en="Date" id={F.receiptDate} />
          </div>
        </Head>

        <p className="lead">
          <span className="zh">茲收到下開款項，特立此據。</span>
          <span className="en"> Received the sums below, for which this receipt is given.</span>
        </p>

        <div className="pair">
          <Block zh="收到" en="Received from">
            <Line zh="姓名" en="Name" id={F.receivedFrom} />
            <Line zh="證件" en="HKID / BR" id={F.receivedFromId} />
            <Line zh="地址" en="Address" id={F.payerAddress} />
            <Line zh="電話" en="Tel" id={F.payerTel} />
          </Block>
          <Block zh="物業" en="Premises">
            <Line zh="地址" en="Address" id={F.premisesAddress} />
            <div className="line">
              <Lab zh="期間" en="Period" />
              <Fill id={F.periodFrom} width="grow" />
              <span className="to">至</span>
              <Fill id={F.periodTo} width="grow" />
            </div>
          </Block>
        </div>

        <Block zh="款項" en="Sums">
          <div className="line">
            <Lab zh="合計港幣" en="The sum of HK$" />
            <Fill id={F.total} width="lg" />
          </div>
          <Line zh="大寫" en="Amount in words" id={F.amountInWords} />
          <table className="lines">
            <thead>
              <tr>
                <th>項目 Description</th>
                <th className="num">金額 Amount</th>
              </tr>
            </thead>
            <tbody>
              <Item tick={S.forDeposit} name="保證金 Security deposit" amountId={F.depositAmount} />
              <Item tick={S.forRent} name="上期租金 Rent in advance" amountId={F.rentAmount} />
              <Item tick={S.forStamp} name="印花稅（租客部分） Stamp duty, tenant's share" amountId={F.stampAmount} />
              <Item tick={S.forCommission} name="代理佣金 Agency commission" amountId={F.commissionAmount} />
              <Item
                tick={S.forOther1}
                name="其他 Other"
                extra={<Fill id={F.other1Desc} width="grow" />}
                amountId={F.other1Amt}
              />
              <Item
                tick={S.forOther2}
                name="其他 Other"
                extra={<Fill id={F.other2Desc} width="grow" />}
                amountId={F.other2Amt}
              />
              <tr className="total">
                <td>合計 Total</td>
                <td className="num">
                  <Amount id={F.total} />
                </td>
              </tr>
            </tbody>
          </table>
        </Block>

        <Block zh="付款方式" en="Paid by">
          <div className="ticks">
            <Tick id={S.payCash}>現金 Cash</Tick>
            <Tick id={S.payCheque}>支票 Cheque</Tick>
            <Tick id={S.payTransfer}>轉帳 Transfer</Tick>
          </div>
          <div className="pay-grid">
            <Line zh="支票號碼" en="Cheque no." id={F.chequeNo} />
            <Line zh="銀行" en="Bank" id={F.bankName} />
          </div>
        </Block>

        <Block zh="備註" en="Remarks">
          <Notes id={F.remarks} />
        </Block>

        <div className="signs">
          <div>
            <Line zh="業主" en="Landlord" id={F.landlordName} />
            <div className="sign-rule" />
            <div className="sign-cap">簽署 Signature</div>
          </div>
          <div>
            <Line zh="收款人" en="Received by" id={F.receivedByName} />
            <Line zh="證件" en="HKID / BR" id={F.receivedById} />
            <div className="sign-rule" />
            <div className="sign-cap">簽署 Signature</div>
          </div>
        </div>
      </MoneyDoc>
    </ModeProvider>
  );
}
