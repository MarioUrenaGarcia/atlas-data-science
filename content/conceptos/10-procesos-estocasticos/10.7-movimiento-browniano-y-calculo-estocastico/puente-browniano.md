---
id: puente-browniano
titulo: Puente browniano
titulo_en: Brownian bridge
alias:
  - movimiento browniano anclado
  - puente de Wiener
modulo: 10
submodulo: '10.7'
orden: 7
nivel: avanzado
prerrequisitos:
  - movimiento-browniano
etiquetas:
  - movimiento browniano
  - procesos gaussianos
  - condicionamiento
  - interpolación
resumen: >
  Movimiento browniano condicionado a regresar a un valor fijo en un tiempo final T. Es gaussiano, con
  varianza t(T - t)/T, máxima a la mitad del intervalo y nula en los extremos.
formula: 'B_t = W_t - \frac{t}{T}\, W_T, \qquad \operatorname{Var}(B_t) = \frac{t(T - t)}{T}, \qquad \operatorname{Cov}(B_s, B_t) = \frac{s(T - t)}{T}'
visualizacion:
  componente: StochasticPaths
  parametros:
    proceso: puente-browniano
    valores:
      sigma: 1
    trayectorias: 200
    horizonte: 1
    pasos: 500
    corte: 0.5
referencias:
  - clave: karlin-taylor
  - clave: durrett
publicado: true
---

## Intuición

Un barco registra su posición a las 10 y a las 11, pero entre esas horas no hay datos. Si su desplazamiento se modela como un movimiento browniano, ¿qué trayectorias son compatibles con los dos registros? Todas tienen que empezar en la primera posición y terminar en la segunda. El movimiento browniano condicionado a esos dos extremos es un puente browniano.

La incertidumbre se comporta como se esperaría: es nula en los extremos, donde la posición se conoce, y máxima a la mitad del intervalo, donde se está más lejos de cualquier dato. Además, el puente tiene una tendencia que lo empuja hacia el punto final: si a media hora va muy arriba, en promedio bajará para llegar a tiempo.

El puente aparece al rellenar detalle entre puntos ya simulados de una trayectoria, al construir el movimiento browniano por refinamientos sucesivos y en la estadística, donde la diferencia entre una función de distribución empírica y la verdadera, reescalada, converge a un puente browniano.

## Definición

:::definicion[Puente browniano]
Con $T > 0$, el puente browniano de 0 a 0 en $[0, T]$ es el proceso
$$
B_t = W_t - \frac{t}{T}\, W_T, \qquad 0 \le t \le T,
$$
que tiene la misma ley que $W$ condicionado a $W_T = 0$. Es un proceso gaussiano centrado con
$$
\operatorname{Cov}(B_s, B_t) = \frac{s(T - t)}{T}, \qquad s \le t.
$$
El puente de $a$ a $b$ es $a + \frac{t}{T}(b - a) + B_t$.
:::

Equivalentemente, es la solución de $dB_t = -\frac{B_t}{T - t}\, dt + dW_t$ con $B_0 = 0$, cuya deriva empuja al proceso hacia 0 con más fuerza conforme se acerca el tiempo final.

:::nota[Qué significa cada símbolo]
- $B_t$: puente browniano en el tiempo $t$.
- $W_t$: movimiento browniano estándar; $W_T$, su valor en el tiempo final.
- $T$: tiempo final, en el que el puente vuelve a su valor fijado.
- $s \le t$: dos tiempos del intervalo $[0, T]$.
- $a$, $b$: valores fijados al inicio y al final.
- $-B_t/(T - t)$: deriva que atrae al puente hacia su valor final.
:::

## Cómo usar la visualización

Las trayectorias parten de 0 y regresan a 0 en el tiempo final; el abanico se abre y se vuelve a cerrar. En el corte se acumula el histograma de los valores con la densidad normal de varianza $\sigma^2 t(T - t)/T$. El panel compara la media y la varianza observadas con las teóricas.

Se controlan la volatilidad, el número de trayectorias y el instante del corte.

Experimentos sugeridos:

- Pon el corte a la mitad y verifica que la varianza observada se acerca a $T/4 = 0.25$.
- Mueve el corte a 0.9 y observa que la varianza baja a $0.09$, aunque se esté lejos del inicio.
- Compara con un movimiento browniano libre: allí la varianza crece hasta el final, aquí vuelve a cero.

## Ejemplo

Un barco registra la misma posición a las 10 y a las 11; su desviación lateral entre esos registros se modela como un puente browniano con $\sigma = 2$ kilómetros por raíz de hora y $T = 1$ hora.

1. A las 10 y media, $t = 0.5$: varianza $\sigma^2\, t(T - t)/T = 4 \cdot 0.25 = 1$, desviación 1 km.
2. A las 10 y cuarto, $t = 0.25$: varianza $4 \cdot 0.25 \cdot 0.75 = 0.75$, desviación 0.87 km.
3. Covarianza entre las 10 y cuarto y las 10 y media: $4 \cdot 0.25 \cdot 0.5/1 = 0.5$, correlación $0.5/\sqrt{0.75 \cdot 1} = 0.577$.
4. Si a las 10 y media el barco está 1 km a la derecha, la media condicional a las 11 menos cuarto es $1 \cdot \frac{0.25}{0.5} = 0.5$ km: la mitad del camino de regreso.
5. Probabilidad de alejarse más de 2 km a las 10 y media: $P(|Z| > 2) = 0.046$.

:::figura[El ejemplo del barco con σ = 2 en una hora: en el corte de la media hora, la varianza observada se acerca a 1 y el abanico se cierra al final.]{componente="StochasticPaths"}
```yaml
proceso: puente-browniano
valores:
  sigma: 2
trayectorias: 200
horizonte: 1
pasos: 500
corte: 0.5
```
:::

## Propiedades

- **Varianza en forma de parábola.** $\operatorname{Var}(B_t) = t(T - t)/T$, máxima en $t = T/2$ con valor $T/4$.
- **Independencia de $W_T$.** $B_t = W_t - \frac{t}{T} W_T$ es independiente de $W_T$; así se descompone el movimiento browniano en su valor final más un puente.
- **Simetría temporal.** $(B_{T - t})$ es otro puente browniano.
- **Kolmogorov-Smirnov.** $\sqrt{n}\big(\hat F_n(x) - F(x)\big)$ converge a $B_{F(x)}$ con $T = 1$; el máximo de $|B_t|$ da la distribución de Kolmogorov.

:::figura[Propiedad de la parábola de varianza: con T = 4 y el corte en t = 1, la varianza observada se acerca a 1 por 3 entre 4, es decir 0.75.]{componente="StochasticPaths"}
```yaml
proceso: puente-browniano
valores:
  sigma: 1
trayectorias: 80
horizonte: 4
pasos: 500
corte: 0.25
```
:::

## Errores comunes

- **Construirlo como $W_t$ y cambiar solo el último punto.** Forzar $W_T = 0$ sin ajustar los demás valores produce un salto final; el puente corrige toda la trayectoria con $-\frac{t}{T} W_T$.
- **Suponer incrementos independientes.** Los incrementos del puente están correlacionados negativamente: si sube al principio, debe bajar después.
- **Pensar que la incertidumbre crece con el tiempo.** Crece solo hasta la mitad del intervalo y luego disminuye hasta anularse.

:::figura[Error común: la incertidumbre no crece hasta el final. Con el corte en t = 0.9, la varianza es solo 0.09, menor que a la mitad del intervalo.]{componente="StochasticPaths"}
```yaml
proceso: puente-browniano
valores:
  sigma: 1
trayectorias: 80
horizonte: 1
pasos: 500
corte: 0.9
```
:::

## Conexiones

Es el [[movimiento-browniano]] condicionado a su valor final, un proceso gaussiano cuyas marginales conjuntas son una [[distribucion-normal-multivariada]]. Sirve para rellenar detalle en las [[propiedades-de-las-trayectorias-brownianas]] y en el [[movimiento-browniano-como-limite-de-caminatas-aleatorias|límite de caminatas]], y su máximo da la ley de la [[prueba-de-kolmogorov-smirnov]].

## Formulario

:::formula[Construcción]
$$
B_t = W_t - \frac{t}{T}\, W_T
$$

- $B_t$: puente browniano; $W_t$: movimiento browniano.
- $T$: tiempo final.
:::

:::formula[Covarianza]
$$
\operatorname{Cov}(B_s, B_t) = \frac{s(T - t)}{T}, \qquad s \le t
$$

- $s$, $t$: tiempos en $[0, T]$.
- Con $s = t$ da la varianza $t(T - t)/T$.
:::

:::formula[Puente entre dos valores]
$$
X_t = a + \frac{t}{T}(b - a) + \sigma B_t
$$

- $a$, $b$: valores al inicio y al final.
- $\sigma$: volatilidad.
:::

:::formula[Media condicional hacia adelante]
$$
\mathbb{E}[B_u \mid B_t = x] = x\,\frac{T - u}{T - t}, \qquad t \le u \le T
$$

- $x$: valor observado en el tiempo $t$.
- $u$: tiempo posterior; la media se acerca linealmente a 0 en $T$.
:::
