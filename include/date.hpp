#ifndef DATE_HPP
#define DATE_HPP

#include "manual.hpp"
#include "error.hpp"

class Date {
private:
    unsigned int day;
    unsigned int month;
    unsigned int year;
    Weekday weekday;
public:
    Date();
    Date(unsigned int d, unsigned int m, unsigned int y);
    inline unsigned int daysFromBaseDate(unsigned int d, unsigned int m, unsigned int y);
    inline Weekday setWeekday(unsigned d, unsigned int m, unsigned int y);
    bool isDateValid(unsigned int d, unsigned int m, unsigned int y);
};


#endif