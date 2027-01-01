CXX := g++
CXXFLAGS := -std=c++20 -Wall -Iinclude

SRC_DIR := src
OBJ_DIR := build
INCLUDE_DIR := include

TARGET := UTrello

SRCS := $(wildcard $(SRC_DIR)/*.cpp $(SRC_DIR)/cli/*.cpp)
OBJS := $(patsubst $(SRC_DIR)/%.cpp, $(OBJ_DIR)/%.o, $(SRCS))

all: $(TARGET)

$(TARGET): $(OBJS)
	$(CXX) $(OBJS) -o $@

$(OBJ_DIR)/%.o: $(SRC_DIR)/%.cpp
	@mkdir -p $(dir $@)
	$(CXX) $(CXXFLAGS) -c $< -o $@

clean:
	rm -rf $(OBJ_DIR) $(TARGET)

run:
	@./$(TARGET) holidays.csv

test:
	@./$(TARGET) holidays.csv < 4.in > out.txt

.PHONY: all clean run test