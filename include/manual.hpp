#ifndef MANUAL_HPP
#define MANUAL_HPP

#include <iostream>
#include <vector>
#include <memory>
#include <string>
#include <fstream>
#include <sstream>
#include <stdexcept>
using namespace std;

#define wall cout << "------------------------" << endl

const char COMMA_SEPARATOR = ',';
const unsigned int BASE_YEAR = 1404;
const unsigned int BASE_MONTH = 1;
const unsigned int BASE_DAY = 1;
const unsigned int YEAR = 360;
const unsigned int MONTH = 30;

const string SATURDAY = "Saturday";
const string SUNDAY = "Sunday";
const string MONDAY = "Monday";
const string TUESDAY = "Tuesday";
const string WEDNESDAY = "Wednesday";
const string THURSDAY = "Thursday";
const string FRIDAY = "Friday";

enum class Weekday {
    Saturday,
    Sunday,
    Monday,
    Tuesday,
    Wednesday,
    Thursday,
    Friday
};

enum ReqType {
    POST,
    GET,
    PUT,
    DELETE
};

#endif