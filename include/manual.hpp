#ifndef MANUAL_HPP
#define MANUAL_HPP

#include <iostream>
#include <vector>
#include <memory>
#include <string>
#include <fstream>
#include <sstream>
#include <stdexcept>
#include <iomanip>
#include <algorithm>
#include <unordered_map>
#include <utility>
using namespace std;

#define wall cout << "------------------------" << endl

const char CSV_DELIMITER = ',';
const char WEEKDAYS_DELIMITER = ',';
const char GUESTS_DELIMITER = ',';
const char COMMAND_DELIMITER = ' ';
const char DATE_DELIMITER = '/';
const char STRING_WRAPPER = '"';
const string QUERY_STRING_DELIMITER = "?";

const unsigned int BASE_YEAR = 1404;
const unsigned int BASE_MONTH = 1;
const unsigned int BASE_DAY = 1;
const unsigned int BASE_TIME = 0;
const unsigned int MIN_HOUR = 0;
const unsigned int MAX_HOUR = 23;
const unsigned int YEAR = 360;
const unsigned int MONTH = 30;
const unsigned int YEAR_MONTHS = 12;
const unsigned int MAX_NUMBER = 1000000000;

const unsigned int SIGNING_ARGUMENTS_COUNT = 2;
const unsigned int ADD_TASK_COUNT = 4;
const unsigned int ADD_TASK_REQUIRED_COUNT = 3;
const unsigned int EDIT_TASK_COUNT = 5;
const unsigned int EDIT_TASK_REQUIRED_COUNT = 2;
const unsigned int ADD_NORMAL_EVENT_COUNT = 5;
const unsigned int ADD_NORMAL_EVENT_REQUIRED_COUNT = 4;
const unsigned int ADD_DAILY_EVENT_COUNT = 6;
const unsigned int ADD_DAILY_EVENT_REQUIRED_COUNT = 5;
const unsigned int ADD_WEEKLY_EVENT_COUNT = 7;
const unsigned int ADD_WEEKLY_EVENT_REQUIRED_COUNT = 6;
const unsigned int ADD_MONTHLY_EVENT_COUNT = 7;
const unsigned int ADD_MONTHLY_EVENT_REQUIRED_COUNT = 6;
const unsigned int ADD_JOIN_EVENT_COUNT = 6;
const unsigned int ADD_JOIN_EVENT_REQUIRED_COUNT = 5;
const unsigned int REPORT_COUNT = 3;
const unsigned int REPORT_REQUIRED_COUNT = 1;
const unsigned int INVITATION_REQUIRED_COUNT = 1;

const string LOGGED_IN_ERROR = "UserAlreadyLoggedIn";
const string PERMISSION_DENIED_ERROR = "Permission Denied";
const string BAD_REQUEST_ERROR = "Bad Request";
const string NOT_FOUND_ERROR = "Not Found";
const string EMPTY_ERROR = "Empty";
const string OVERLAP_ERROR = "Overlap";
const string HOLIDAY_ERROR = "Holiday Found";
const string OK = "OK";

namespace Request {
    const string POST = "POST";
    const string GET = "GET";
    const string PUT = "PUT";
    const string DELETE = "DELETE";
}

namespace Key {
    const string USERNAME = "username";
    const string PASSWORD = "password";
    const string DATE = "date";
    const string TIME = "time";
    const string TITLE = "title";
    const string DESCRIPTION = "description";
    const string TASK_ID = "task_id";
    const string START_TIME = "start_time";
    const string END_TIME = "end_time";
    const string START_DATE = "start_date";
    const string GUESTS = "guests";
    const string END_DATE = "end_date";
    const string DURATION = "duration";
    const string TYPE = "type";
    const string WEEKDAYS = "week_days";
    const string DAY = "day";
    const string FROM = "from";
    const string TO = "to";
    const string INVITATION_ID = "invitation_id";
}

namespace Path {
    const string SIGNUP = "signup";
    const string LOGIN = "login";
    const string LOGOUT = "logout";
    const string TASK = "task";
    const string EVENT = "event";
    const string PERIODIC_EVENT = "periodic_event";
    const string JOIN_EVENT = "join_event";
    const string REPORT = "report";
    const string CONFIRM_JOIN_EVENT = "confirm_join_event";
    const string REJECT_JOIN_EVENT = "reject_join_event";
}

namespace PeriodTypeName {
    const string DAILY = "Daily";
    const string WEEKLY = "Weekly";
    const string MONTHLY = "Monthly";
}

const string SATURDAY = "Saturday";
const string SUNDAY = "Sunday";
const string MONDAY = "Monday";
const string TUESDAY = "Tuesday";
const string WEDNESDAY = "Wednesday";
const string THURSDAY = "Thursday";
const string FRIDAY = "Friday";

namespace ActTypeName {
    const string TASK = "task";
    const string NORMAL_EVENT = "event";
    const string PERIODIC_EVENT = "periodic_event";
    const string JOIN_EVENT = "join_event";
}

enum class Weekday {
    Saturday,
    Sunday,
    Monday,
    Tuesday,
    Wednesday,
    Thursday,
    Friday
};

enum class ActType {
    TASK,
    NORMAL_EVENT,
    PERIODIC_EVENT,
    JOIN_EVENT
};

enum class PeriodType {
    DAILY,
    WEEKLY,
    MONTHLY
};

Weekday strToWeekday(string str);
ActType strToActType(string str);
string periodTypeToStr(PeriodType type);

#endif