#ifndef VECTOR
#define VECTOR
#include <stdexcept>
#include <vector>

template <typename T>
class Vector
{
private:
	int n;	 // number of elements
	T *data;

public:
	class Iterator
	{
	public:
		using value_type = T;
		using difference_type = std::ptrdiff_t;
		using pointer = T *;
		using reference = T &;

		Iterator() : v(nullptr), i(0) {}
		Iterator(Vector<T> *v, int i) : v(v), i(i) {}

		reference operator*() { return (*v)[i]; }
		const T &operator*() const { return (*v)[i]; }
		pointer operator->() { return &((*v)[i]); }
		reference operator[](int m) { return (*v)[i + m]; }

		Iterator &operator++() { ++i; return *this; }
		Iterator operator++(int) { Iterator r(*this); ++i; return r; }
		Iterator &operator--() { --i; return *this; }
		Iterator operator--(int) { Iterator r(*this); --i; return r; }

		Iterator &operator+=(int n) { i += n; return *this; }
		Iterator &operator-=(int n) { i -= n; return *this; }
		Iterator operator+(int n) const { Iterator r(*this); return r += n; }
		Iterator operator-(int n) const { Iterator r(*this); return r -= n; }
		difference_type operator-(const Iterator &r) const { return i - r.i; }

		bool operator<(const Iterator &r) const { return i < r.i; }
		bool operator<=(const Iterator &r) const { return i <= r.i; }
		bool operator>(const Iterator &r) const { return i > r.i; }
		bool operator>=(const Iterator &r) const { return i >= r.i; }
		bool operator==(const Iterator &r) const { return i == r.i; }
		bool operator!=(const Iterator &r) const { return i != r.i; }

	private:
		Vector<T> *v;
		int i;
	};

	Vector();
	Vector(const std::vector<T> &values);
	Vector(const Vector<T> &other);
	Vector<T> &operator=(const Vector<T> &other);
	~Vector();

private:
	void copyFrom(const Vector<T> &other);
	void free();

public:
	T &operator[](int index);
	const T &operator[](int index) const;
	int size() const;
	bool isEmpty() const;

	Iterator begin();
	Iterator end();
};

template <typename T>
Vector<T>::Vector() : n(0), data(nullptr)
{
}

template <typename T>
Vector<T>::Vector(const std::vector<T> &values) : n(values.size()), data(new T[values.size()])
{
	for (int i = 0; i < n; i++)
	{
		data[i] = values[i];
	}
}

template <typename T>
Vector<T>::Vector(const Vector<T> &other)
{
	copyFrom(other);
}

template <typename T>
Vector<T> &Vector<T>::operator=(const Vector<T> &other)
{
	if (this != &other)
	{
		free();
		copyFrom(other);
	}

	return *this;
}

template <typename T>
Vector<T>::~Vector()
{
	free();
}

template <typename T>
void Vector<T>::copyFrom(const Vector<T> &other)
{
	n = other.n;
	data = new T[n];

	for (int i = 0; i < n; i++)
	{
		data[i] = other.data[i];
	}
}

template <typename T>
void Vector<T>::free()
{
	delete[] data;
	data = nullptr;
	n = 0;
}

template <typename T>
T &Vector<T>::operator[](int index)
{
	if (index < 0 || index >= n)
	{
		throw std::out_of_range("Vector::operator[]");
	}

	return data[index];
}

template <typename T>
const T &Vector<T>::operator[](int index) const
{
	if (index < 0 || index >= n)
	{
		throw std::out_of_range("Vector::operator[]");
	}

	return data[index];
}

template <typename T>
int Vector<T>::size() const
{
	return n;
}

template <typename T>
bool Vector<T>::isEmpty() const
{
	return n == 0;
}

template <typename T>
typename Vector<T>::Iterator Vector<T>::begin()
{
	return Iterator(this, 0);
}

template <typename T>
typename Vector<T>::Iterator Vector<T>::end()
{
	return Iterator(this, n);
}

#endif