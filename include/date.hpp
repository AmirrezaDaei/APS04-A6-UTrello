#ifndef DATE_HPP
#define DATE_HPP

#include "manual.hpp"
#include "error.hpp"

class Date {
private:
    unsigned int day;
    unsigned int month;
    unsigned int year;
    unsigned int time;
    Weekday weekday;
public:
    Date();
    Date(unsigned int d, unsigned int m, unsigned int y);
    Date(unsigned int d, unsigned int m, unsigned int y, unsigned int h);
    inline unsigned int daysFromBaseDate(unsigned int d, unsigned int m, unsigned int y);
    inline Weekday setWeekday(unsigned d, unsigned int m, unsigned int y);
    bool isDateValid(unsigned int d, unsigned int m, unsigned int y);
    bool isTimeValid(unsigned int h);
};


#endif