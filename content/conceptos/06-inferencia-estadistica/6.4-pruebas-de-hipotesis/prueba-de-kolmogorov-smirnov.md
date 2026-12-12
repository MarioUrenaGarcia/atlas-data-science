---
id: prueba-de-kolmogorov-smirnov
titulo: Prueba de Kolmogorov-Smirnov
titulo_en: Kolmogorov-Smirnov test
alias:
  - prueba K-S
  - estadístico D de Kolmogorov
modulo: 6
submodulo: '6.4'
orden: 32
nivel: intermedio
prerrequisitos:
  - valor-p
  - funcion-de-distribucion-empirica
etiquetas:
  - inferencia
  - bondad de ajuste
  - distribución empírica
  - no paramétrica
resumen: >
  Compara la función de distribución empírica de los datos con una distribución completamente especificada,
  usando la máxima distancia vertical entre ambas. Su distribución nula no depende de la distribución probada.
formula: 'D_n = \sup_x \big|\hat{F}_n(x) - F_0(x)\big|,\qquad P\big(\sqrt{n}D_n > \lambda\big) \to 2\sum_{j=1}^{\infty}(-1)^{j-1}e^{-2j^2\lambda^2}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: normalidad
    poblacion: colas-pesadas
    n: 50
    resaltar: kolmogorov-smirnov
referencias:
  - clave: wasserman
  - clave: durrett
publicado: true
---

## Intuición

La función de distribución empírica sube un escalón de $1/n$ en cada dato. Si los datos provienen de una distribución $F_0$, la escalera empírica se pega a la curva $F_0$. La **prueba de Kolmogorov-Smirnov** mide la mayor separación vertical entre ambas: si en algún punto la escalera se aleja demasiado de la curva, los datos no parecen venir de $F_0$.

Su gran virtud es que, cuando $F_0$ es continua y está completamente especificada, la distribución del estadístico bajo la nula es la misma para cualquier $F_0$. Su limitación es que es poco sensible a diferencias en las colas, donde ambas funciones están cerca de 0 o de 1, y que si los parámetros se estiman con los mismos datos su distribución cambia.

## Definición

:::definicion[Prueba de Kolmogorov-Smirnov de una muestra]
Para $H_0$: los datos provienen de la distribución continua $F_0$, completamente especificada,
$$
D_n = \sup_x \big|\hat{F}_n(x) - F_0(x)\big|.
$$
Bajo $H_0$, la distribución de $D_n$ no depende de $F_0$, y $P(\sqrt{n}D_n > \lambda) \to 2\sum_{j \ge 1}(-1)^{j-1}e^{-2j^2\lambda^2}$. El valor crítico al 5 % es aproximadamente $1.358/\sqrt{n}$.
:::

La versión de dos muestras compara dos distribuciones empíricas con el mismo tipo de estadístico.

:::nota[Qué significa cada símbolo]
- $\hat{F}_n$: distribución empírica de $n$ datos; $F_0$: distribución propuesta.
- $D_n$: máxima distancia vertical; $\sup_x$: supremo sobre todos los $x$.
- $\lambda$: umbral; $j$: índice de la serie de Kolmogorov.
:::

## Cómo usar la visualización

Muestras de 50 datos de una población con colas pesadas, estandarizada, probadas contra la normal estándar completamente especificada. Las barras comparan la proporción de rechazos de cinco pruebas; Kolmogorov-Smirnov está resaltada.

Experimentos sugeridos:

1. Frente a colas pesadas, Kolmogorov-Smirnov rechaza mucho menos que Shapiro-Wilk o Anderson-Darling.
2. Cambiar a asimétrica: su potencia mejora, porque la diferencia aparece en el centro de la distribución.
3. Cambiar a normal: todas rondan el 5 %.

## Ejemplo

Las duraciones de 12 llamadas a un centro de atención (2.1, 3.4, 1.2, 2.8, 0.5, 2.2, 2.9, 5.8, 1.9, 2.4, 3.1 y 7.2 minutos, con media 2.96) se prueban contra una normal con media 2.5 y desviación 1, fijadas de antemano.

1. Se ordenan los datos y en cada uno se compara $F_0(x_{(i)})$ con $i/12$ y con $(i - 1)/12$.
2. La mayor diferencia es $D_{12} = 0.166$.
3. Valor crítico al 5 %: aproximadamente $1.358/\sqrt{12} = 0.39$ (con corrección para $n$ pequeño, algo menos).
4. $p = 0.86$ con la distribución asintótica (0.84 con la exacta para 12 datos): no se rechaza esa normal específica.

:::figura[Doce datos asimétricos: Kolmogorov-Smirnov rechaza en apenas 16 % de las muestras, frente a 54 % de Shapiro-Wilk.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: asimetrica
n: 12
resaltar: kolmogorov-smirnov
```
:::

## Propiedades

- **Libre de distribución** bajo $H_0$ con $F_0$ continua y conocida.
- **Sensible al centro**, poco a las colas.
- **Banda de confianza:** invertida da la banda simultánea de Kolmogorov para $F$.
- **Dos muestras:** compara dos distribuciones sin suponer su forma.

:::figura[Población bimodal con 100 datos: la diferencia está en el centro y Kolmogorov-Smirnov la detecta en cerca de 80 % de las muestras, aunque las otras pruebas lo hacen casi siempre.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: bimodal
n: 100
resaltar: kolmogorov-smirnov
```
:::

## Errores comunes

- **Estimar media y desviación con los mismos datos y usar las tablas de Kolmogorov.** La prueba se vuelve muy conservadora; corresponde Lilliefors.
- **Usarla para distribuciones discretas sin ajuste.** La distribución nula cambia.
- **Esperar que detecte diferencias en las colas.** Es su punto débil.

:::figura[Colas pesadas con 200 datos: aun con muestra grande Kolmogorov-Smirnov rechaza menos que las demás pruebas.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: colas-pesadas
n: 200
resaltar: kolmogorov-smirnov
```
:::

## Conexiones

Se basa en la [[funcion-de-distribucion-empirica]] y su teoría en el [[teorema-de-glivenko-cantelli]]. Su variante con parámetros estimados es la [[prueba-de-lilliefors]]; la [[prueba-de-anderson-darling]] pondera más las colas. Invertida da las [[bandas-de-confianza-simultaneas]].

## Formulario

:::formula[Estadístico D]
$$
D_n = \sup_x \big|\hat{F}_n(x) - F_0(x)\big|
$$

- $D_n$: estadístico con $n$ datos; $\sup_x$: supremo sobre todos los $x$; $\hat{F}_n$: distribución empírica; $F_0$: distribución propuesta.
:::

:::formula[Cálculo con datos ordenados]
$$
D_n = \max_i \max\Big\{\frac{i}{n} - F_0(x_{(i)}),\ F_0(x_{(i)}) - \frac{i - 1}{n}\Big\}
$$

- $D_n$: estadístico; $n$: tamaño; $i$: posición; $x_{(i)}$: dato ordenado $i$; $F_0$: distribución propuesta.
:::

:::formula[Distribución límite de Kolmogorov]
$$
P\big(\sqrt{n}D_n > \lambda\big) \to 2\sum_{j=1}^{\infty}(-1)^{j-1}e^{-2j^2\lambda^2}
$$

- $D_n$: estadístico; $n$: tamaño; $\lambda$: umbral, con $\lambda = 1.358$ para el 5 %; $j$: índice de la suma; $e$: base del logaritmo natural.
:::
