#include "date.hpp"

Date::Date() {
    day = BASE_DAY;
    month = BASE_MONTH;
    year = BASE_YEAR;
    weekday = Weekday::Friday;
}

Date::Date(string date_) {
    vector<unsigned int> date = readDate(date_);
    if(date.size() != 3)
        throw InvalidDate(BAD_REQUEST_ERROR);
    *this = Date(date[0], date[1], date[2]);
}

Date::Date(unsigned int y, unsigned int m, unsigned int d) {
    if(!isDateValid(y, m, d))
        throw InvalidDate(BAD_REQUEST_ERROR);
    year = y;
    month = m;
    day = d;
    weekday = setWeekday(y, m, d);
}

inline unsigned int Date::daysFromBaseDate(unsigned int y, unsigned int m, unsigned int d) {
    return (y - BASE_YEAR) * YEAR + (m - BASE_MONTH) * MONTH + (d - BASE_DAY);
}

inline Weekday Date::setWeekday(unsigned int y, unsigned int m, unsigned int d) {
    return static_cast<Weekday>((static_cast<int>(Weekday::Friday) + (daysFromBaseDate(y, m, d))) % 7);
}

bool Date::isDateValid(unsigned int y, unsigned int m, unsigned int d) {
    if(y < BASE_YEAR || m < 1 || m > YEAR_MONTHS || d < 1 || d > MONTH)
        return false;
    return true;
}

vector<unsigned int> Date::readDate(string date) {
    vector<unsigned int> result;
    istringstream iss(date);
    string num;
    while(getline(iss, num, DATE_DELIMITER)) {
        if(num.empty())
            throw InvalidDate(BAD_REQUEST_ERROR);
        for(char c : num) {
            if(c < '0' || c > '9')
                throw InvalidDate(BAD_REQUEST_ERROR);
        }
        result.push_back(stoi(num));
    }
    if(!date.empty() && date.back() == DATE_DELIMITER)
        throw InvalidDate(BAD_REQUEST_ERROR);
    return result;
}

void Date::advanceByOneDay() {
    day++;
    if (day > MONTH) {
        day = 1;
        month++;
        if (month > YEAR_MONTHS) {
        month = 1;
        year++;
        }
    }
    weekday = static_cast<Weekday>((static_cast<int>(weekday) + 1) % 7); 
}

string Date::formattedDate() const {
    ostringstream oss;
    oss << year << DATE_DELIMITER << setfill('0') << setw(2) << month << DATE_DELIMITER << setw(2) << day;
    return oss.str();
}

bool Date::operator==(const Date& date) const {
    if(date.day == day && date.month == month && date.year == year)
        return true;
    return false;
}

bool Date::operator<=(const Date& date) const {
    if(year < date.year) 
        return true;
    if(year > date.year) 
        return false;
    if(month < date.month) 
        return true;
    if(month > date.month) 
        return false;
    if(day <= date.day)
        return true;
    return false;
}

bool Date::operator<(const Date& date) const {
    if(year < date.year) 
        return true;
    if(year > date.year) 
        return false;
    if(month < date.month) 
        return true;
    if(month > date.month) 
        return false;
    if(day < date.day)
        return true;
    return false;
}

bool Date::operator!=(const Date& date) const {
    if(day == date.day && month == date.month && year == date.year)
        return false;
    return true;
}