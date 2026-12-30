/** What both sides of the 拍卖行 know. */
export const FEE=.08,LOTS=12,HOURS=48,AUCTION_LV=10,PRICE_MAX=9999999,PER=8
export const feeOf=price=>Math.max(1,Math.round(price*FEE))
