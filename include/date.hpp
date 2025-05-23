#ifndef DATE_HPP
#define DATE_HPP

#include "manual.hpp"

class Date {
private:
    unsigned int day;
    unsigned int month;
    unsigned int year;
    unsigned int time;
public:
    Date();
    Date(unsigned int d, unsigned int m, unsigned int y);
    Date(unsigned int d, unsigned int m, unsigned int y, unsigned int h);
};


#endif