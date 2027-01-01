#ifndef DATE_HPP
#define DATE_HPP

#include "manual.hpp"
#include "error.hpp"

class Date {
private:
    unsigned int year;
    unsigned int month;
    unsigned int day;
    Weekday weekday;
public:
    Date();
    Date(string date);
    Date(unsigned int y, unsigned int m, unsigned int d);
    vector<unsigned int> readDate(string date);
    inline unsigned int daysFromBaseDate(unsigned int y, unsigned int m, unsigned int d);
    inline Weekday setWeekday(unsigned int y, unsigned int m, unsigned int d);
    bool isDateValid(unsigned int y, unsigned int m, unsigned int d);
    bool operator==(const Date& date) const;
    bool operator<=(const Date& date) const;
    bool operator<(const Date& date) const;
    bool operator!=(const Date& date) const;
    void advanceByOneDay();
    string formattedDate() const;
    unsigned int getYear() {return year;};
    unsigned int getMonth() {return month;};
    unsigned int getDay() {return day;};
    Weekday getWeekday() {return weekday;}
};


#endif