---
id: modelo-de-urnas-de-ehrenfest
titulo: Modelo de urnas de Ehrenfest
titulo_en: Ehrenfest urn model
alias:
  - urnas de Ehrenfest
  - modelo de difusión de Ehrenfest
  - perros y pulgas
modulo: 10
submodulo: '10.3'
orden: 21
nivel: intermedio
prerrequisitos:
  - reversibilidad-y-balance-detallado
  - distribucion-binomial
etiquetas:
  - cadenas de Markov
  - difusión
  - física estadística
  - recurrencia
resumen: >
  N bolas repartidas en dos urnas; en cada paso una bola elegida al azar cambia de urna. El número de
  bolas en una urna tiende al equilibrio N/2 y su estacionaria es Binomial(N, 1/2).
formula: 'P(k \to k - 1) = \frac{k}{N},\ \ P(k \to k + 1) = \frac{N - k}{N}; \qquad \pi_k = \binom{N}{k}2^{-N}'
visualizacion:
  componente: EhrenfestUrns
  parametros:
    bolas: 20
    inicial: 20
    pasos: 3000
referencias:
  - clave: karlin-taylor
  - clave: ross-procesos
publicado: true
---

## Intuición

Dos recipientes conectados contienen moléculas de gas. Al inicio todas están en el recipiente de la izquierda. Con el tiempo, las moléculas pasan de un lado a otro y el gas termina repartido más o menos por mitades. Una vez en equilibrio, nunca se ve que todo el gas vuelva espontáneamente a un solo recipiente. ¿Es imposible que ocurra?

Paul y Tatiana Ehrenfest propusieron un modelo sencillo para responder: $N$ bolas en dos urnas, y en cada paso se elige una bola al azar y se cambia de urna. Si una urna tiene muchas bolas, es más probable que la bola elegida salga de ella; eso empuja al sistema hacia el equilibrio, como una fuerza restauradora.

El modelo reconcilia dos ideas que parecían en conflicto. Por un lado, la cadena es recurrente: con probabilidad 1 regresará al estado con todas las bolas en una urna. Por otro, el tiempo esperado de ese regreso es $2^N$ pasos, un número astronómico para un gas real. El equilibrio no es una ley absoluta, sino una abrumadora mayoría de estados.

## Definición

:::definicion[Modelo de Ehrenfest]
Sea $X_n$ el número de bolas en la urna A después de $n$ pasos, con $N$ bolas en total. En cada paso se elige una de las $N$ bolas con igual probabilidad y se cambia de urna:
$$
p_{k,k-1} = \frac{k}{N}, \qquad p_{k,k+1} = \frac{N - k}{N}, \qquad k = 0, \dots, N.
$$
:::

La distribución estacionaria es binomial,
$$
\pi_k = \binom{N}{k}2^{-N},
$$
y cumple el balance detallado $\pi_k \frac{N - k}{N} = \pi_{k+1}\frac{k + 1}{N}$. El valor esperado relaja exponencialmente hacia $N/2$:
$$
\mathbb{E}[X_n] = \frac{N}{2} + \left(X_0 - \frac{N}{2}\right)\left(1 - \frac{2}{N}\right)^n.
$$

:::nota[Qué significa cada símbolo]
- $X_n$: número de bolas en la urna A tras $n$ pasos.
- $N$: número total de bolas.
- $k$: estado, número de bolas en A.
- $p_{k,k-1}$: probabilidad de que la bola elegida esté en A y pase a B.
- $p_{k,k+1}$: probabilidad de que esté en B y pase a A.
- $\pi_k$: probabilidad estacionaria de tener $k$ bolas en A.
- $\binom{N}{k}$: formas de elegir cuáles $k$ bolas están en A.
- $X_0$: número inicial de bolas en A.
:::

## Cómo usar la visualización

Las dos urnas muestran las bolas; la que acaba de cambiar se resalta. Abajo a la izquierda, el número de bolas en A a lo largo del tiempo junto con su valor esperado; a la derecha, la fracción del tiempo con cada número de bolas en A comparada con la binomial. El panel muestra el tiempo medio de regreso al estado inicial según el lema de Kac.

Los controles fijan el número de bolas $N$ y cuántas empiezan en A.

Experimentos sugeridos:

- Con 20 bolas todas en A, observa la caída rápida hacia 10 y las fluctuaciones posteriores de unas cuantas bolas.
- Baja $N$ a 4 con todas en A y observa que el estado inicial reaparece a menudo: su tiempo medio de regreso es solo 16 pasos.

## Ejemplo

Un laboratorio de física usa $N = 4$ partículas que empiezan todas en el recipiente A.

1. Distribución estacionaria: $\boldsymbol{\pi} = (1, 4, 6, 4, 1)/16$ para $k = 0, 1, 2, 3, 4$.
2. Tiempo medio para volver a tener las 4 en A: $1/\pi_4 = 16$ pasos.
3. Valor esperado tras 3 pasos: $2 + (4 - 2)(1 - 0.5)^3 = 2.25$.
4. Con $N = 20$ el tiempo medio de regreso al estado inicial es $2^{20} = 1048576$ pasos, y con un número de moléculas como el de un gas real ($N \approx 10^{23}$) sería inimaginablemente largo.
5. Con $N = 20$ la desviación estándar en equilibrio es $\sqrt{20}/2 = 2.24$ bolas: casi siempre hay entre 6 y 14 bolas en A.

:::figura[El ejemplo del laboratorio: con 4 partículas todas en A, el estado inicial reaparece en promedio cada 16 pasos.]{componente="EhrenfestUrns"}
```yaml
bolas: 4
inicial: 4
pasos: 600
```
:::

## Propiedades

- **Reversible.** Cumple el balance detallado con la estacionaria binomial.
- **Periodo 2.** Cada paso cambia la paridad de $X_n$; las frecuencias de visita convergen a $\boldsymbol{\pi}$, pero la ley de $X_n$ alterna.
- **Relajación de la media.** La distancia al equilibrio de la media se multiplica por $1 - 2/N$ en cada paso.
- **Lema de Kac.** El tiempo medio de regreso a $k$ es $2^N/\binom{N}{k}$: corto cerca del equilibrio y enorme en los extremos.
- **Fluctuaciones.** En equilibrio, $X_n$ tiene media $N/2$ y desviación $\sqrt{N}/2$; la fracción $X_n/N$ fluctúa cada vez menos con $N$ grande.

:::figura[Propiedad de las fluctuaciones: con 60 bolas que empiezan repartidas, la fracción en A casi no se aleja de 1/2 y el histograma se ajusta a la binomial.]{componente="EhrenfestUrns"}
```yaml
bolas: 60
inicial: 30
pasos: 5000
```
:::

## Errores comunes

- **Pensar que el regreso al estado inicial es imposible.** La cadena es recurrente; el regreso ocurre con probabilidad 1, solo que su tiempo medio crece como $2^N$.
- **Esperar que $P(X_n = k)$ converja.** La cadena es periódica; lo que converge es la fracción de tiempo o el promedio de dos pasos consecutivos.
- **Confundir equilibrio con reposo.** En equilibrio las bolas siguen cambiando de urna; lo que se mantiene es la distribución.

:::figura[Error común: confundir equilibrio con reposo. Con 12 bolas que empiezan en equilibrio, la urna A sigue ganando y perdiendo bolas en cada paso.]{componente="EhrenfestUrns"}
```yaml
bolas: 12
inicial: 6
pasos: 1500
```
:::

## Conexiones

Es una cadena de nacimiento y muerte que cumple [[reversibilidad-y-balance-detallado]], con estacionaria [[distribucion-binomial]]. Su [[periodicidad]] de periodo 2 impide la convergencia de la ley de $X_n$, aunque el [[teorema-ergodico-para-cadenas-de-markov]] sí garantiza la convergencia de las frecuencias. El tiempo de regreso es el de la [[recurrencia-positiva-y-nula]] con $m_k = 1/\pi_k$.

## Formulario

:::formula[Transiciones]
$$
p_{k,k-1} = \frac{k}{N}, \qquad p_{k,k+1} = \frac{N - k}{N}
$$

- $k$: bolas en la urna A.
- $N$: total de bolas.
:::

:::formula[Distribución estacionaria]
$$
\pi_k = \binom{N}{k}2^{-N}
$$

- $\pi_k$: probabilidad de tener $k$ bolas en A.
- $\binom{N}{k}$: coeficiente binomial.
- $N$: total de bolas.
:::

:::formula[Valor esperado]
$$
\mathbb{E}[X_n] = \frac{N}{2} + \left(X_0 - \frac{N}{2}\right)\left(1 - \frac{2}{N}\right)^n
$$

- $X_n$: bolas en A tras $n$ pasos.
- $X_0$: bolas iniciales en A.
- $N$: total de bolas.
- $n$: número de pasos.
:::

:::formula[Lema de Kac]
$$
m_k = \frac{1}{\pi_k} = \frac{2^N}{\binom{N}{k}}
$$

- $m_k$: tiempo medio de regreso al estado $k$.
- $\pi_k$: probabilidad estacionaria de $k$.
:::
