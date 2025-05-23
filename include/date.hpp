#ifndef DATE_HPP
#define DATE_HPP

#include "manual.hpp"

class Date {
private:
    int day;
    int month;
    int year;
    int time;
public:
    Date(int d, int m, int y);
    Date(int d, int m, int y, int h);
};


#endif