from datetime import date, timedelta
from typing import Dict, List, Optional, Set
import calendar

# Major Indian Exchange (NSE/BSE) Holidays 2024-2026
INDIAN_MARKET_HOLIDAYS: Dict[date, str] = {
    # 2024
    date(2024, 1, 22): "Special Holiday (Ram Mandir)",
    date(2024, 1, 26): "Republic Day",
    date(2024, 3, 8): "Mahashivratri",
    date(2024, 3, 25): "Holi",
    date(2024, 3, 29): "Good Friday",
    date(2024, 4, 11): "Eid-ul-Fitr",
    date(2024, 4, 17): "Ram Navami",
    date(2024, 5, 1): "Maharashtra Day",
    date(2024, 5, 20): "Lok Sabha Election (Mumbai)",
    date(2024, 6, 17): "Bakrid / Eid al-Adha",
    date(2024, 7, 17): "Muharram",
    date(2024, 8, 15): "Independence Day",
    date(2024, 10, 2): "Mahatma Gandhi Jayanti",
    date(2024, 11, 1): "Diwali Laxmi Pujan",
    date(2024, 11, 15): "Gurunanak Jayanti",
    date(2024, 11, 20): "Maharashtra Assembly Election",
    date(2024, 12, 25): "Christmas",

    # 2025
    date(2025, 2, 26): "Mahashivratri",
    date(2025, 3, 14): "Holi",
    date(2025, 3, 31): "Eid-ul-Fitr",
    date(2025, 4, 10): "Mahavir Jayanti",
    date(2025, 4, 14): "Dr. Ambedkar Jayanti",
    date(2025, 4, 18): "Good Friday",
    date(2025, 5, 1): "Maharashtra Day",
    date(2025, 6, 7): "Bakri Eid",
    date(2025, 8, 15): "Independence Day",
    date(2025, 8, 27): "Ganesh Chaturthi",
    date(2025, 10, 2): "Mahatma Gandhi Jayanti",
    date(2025, 10, 21): "Diwali Laxmi Pujan",
    date(2025, 10, 22): "Diwali Balipratipada",
    date(2025, 11, 5): "Gurunanak Jayanti",
    date(2025, 12, 25): "Christmas",

    # 2026
    date(2026, 1, 26): "Republic Day",
    date(2026, 2, 16): "Mahashivratri",
    date(2026, 3, 4): "Holi",
    date(2026, 3, 20): "Eid-ul-Fitr",
    date(2026, 4, 3): "Good Friday",
    date(2026, 4, 14): "Dr. Ambedkar Jayanti",
    date(2026, 5, 1): "Maharashtra Day",
    date(2026, 5, 28): "Bakrid / Eid al-Adha",
    date(2026, 6, 26): "Muharram",
    date(2026, 10, 2): "Mahatma Gandhi Jayanti",
    date(2026, 10, 20): "Dussehra",
    date(2026, 11, 9): "Diwali Laxmi Pujan",
    date(2026, 11, 10): "Diwali Balipratipada",
    date(2026, 11, 24): "Gurunanak Jayanti",
    date(2026, 12, 25): "Christmas",
}


class MarketCalendar:
    """
    Indian Stock Exchange (NSE/BSE) trading calendar and contract expiry engine.
    """

    EXPIRY_CONVENTIONS = {
        "NIFTY": {"weekly_day": 1, "is_weekly": True, "monthly_day": 1},      # Tuesday (0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri)
        "BANKNIFTY": {"weekly_day": None, "is_weekly": False, "monthly_day": 1}, # Monthly only (Tuesday) post 2024 SEBI rules
        "SENSEX": {"weekly_day": 3, "is_weekly": True, "monthly_day": 3},     # Thursday (BSE benchmark weekly)
        "FINNIFTY": {"weekly_day": None, "is_weekly": False, "monthly_day": 1},# Monthly only (Tuesday)
        "MIDCPNIFTY": {"weekly_day": None, "is_weekly": False, "monthly_day": 0}, # Monthly only (Monday)
    }

    @classmethod
    def is_trading_day(cls, d: date) -> bool:
        """Returns True if the date is a weekday and not an exchange holiday."""
        if d.weekday() >= 5:  # 5=Saturday, 6=Sunday
            return False
        return d not in INDIAN_MARKET_HOLIDAYS

    @classmethod
    def get_holiday_reason(cls, d: date) -> Optional[str]:
        """Returns the holiday name if applicable, or 'Weekend' if Saturday/Sunday."""
        if d.weekday() == 5:
            return "Saturday"
        if d.weekday() == 6:
            return "Sunday"
        return INDIAN_MARKET_HOLIDAYS.get(d)

    @classmethod
    def next_trading_day(cls, d: date) -> date:
        curr = d + timedelta(days=1)
        while not cls.is_trading_day(curr):
            curr += timedelta(days=1)
        return curr

    @classmethod
    def prev_trading_day(cls, d: date) -> date:
        curr = d - timedelta(days=1)
        while not cls.is_trading_day(curr):
            curr -= timedelta(days=1)
        return curr

    @classmethod
    def get_trading_days_in_month(cls, year: int, month: int) -> List[date]:
        num_days = calendar.monthrange(year, month)[1]
        days = []
        for day in range(1, num_days + 1):
            d = date(year, month, day)
            if cls.is_trading_day(d):
                days.append(d)
        return days

    @classmethod
    def get_active_expiry(cls, symbol: str, trade_date: date) -> date:
        """
        Compute the active expiry date for an instrument on a given trade date.
        If the instrument has weekly options (e.g. NIFTY on Tuesday, SENSEX on Thursday),
        returns the nearest upcoming weekly expiry on or after trade_date.
        If monthly only (e.g. BANKNIFTY), returns the last Tuesday of the current month.
        If an expiry lands on an exchange holiday, it shifts back to the preceding trading day.
        """
        cfg = cls.EXPIRY_CONVENTIONS.get(symbol.upper(), cls.EXPIRY_CONVENTIONS["NIFTY"])
        
        if cfg["is_weekly"] and cfg["weekly_day"] is not None:
            target_weekday = cfg["weekly_day"]
            days_ahead = target_weekday - trade_date.weekday()
            if days_ahead < 0:
                days_ahead += 7
            candidate_expiry = trade_date + timedelta(days=days_ahead)
        else:
            # Monthly expiry: find last target weekday of the month
            target_weekday = cfg["monthly_day"]
            last_day_of_month = calendar.monthrange(trade_date.year, trade_date.month)[1]
            last_date = date(trade_date.year, trade_date.month, last_day_of_month)
            offset = (last_date.weekday() - target_weekday) % 7
            candidate_expiry = last_date - timedelta(days=offset)
            
            # If monthly expiry has already passed for this month, roll to next month
            if trade_date > candidate_expiry:
                next_month = trade_date.month + 1 if trade_date.month < 12 else 1
                next_year = trade_date.year if trade_date.month < 12 else trade_date.year + 1
                last_day_next = calendar.monthrange(next_year, next_month)[1]
                last_date_next = date(next_year, next_month, last_day_next)
                offset_next = (last_date_next.weekday() - target_weekday) % 7
                candidate_expiry = last_date_next - timedelta(days=offset_next)

        # Shift to preceding trading day if expiry is a holiday/weekend
        while not cls.is_trading_day(candidate_expiry):
            candidate_expiry -= timedelta(days=1)

        return candidate_expiry
