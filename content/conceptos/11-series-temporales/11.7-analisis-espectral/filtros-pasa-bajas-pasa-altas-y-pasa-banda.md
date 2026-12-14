---
id: filtros-pasa-bajas-pasa-altas-y-pasa-banda
titulo: Filtros pasa bajas, pasa altas y pasa banda
titulo_en: Low-pass, high-pass and band-pass filters
alias:
  - filtro lineal
  - respuesta en frecuencia
  - filtro de paso de banda
modulo: 11
submodulo: '11.7'
orden: 8
nivel: intermedio
prerrequisitos:
  - densidad-espectral-de-potencia
  - promedio-movil-simple
etiquetas:
  - filtrado
  - frecuencias
  - señales
  - suavizamiento
resumen: >
  Un filtro lineal deja pasar unas frecuencias y atenúa otras. Los pasa bajas conservan la tendencia, los pasa altas las
  fluctuaciones rápidas y los pasa banda un rango de ciclos, como el ciclo económico.
formula: 'y_t = \sum_j a_j x_{t-j},\qquad f_y(\omega) = |A(\omega)|^2 f_x(\omega)'
visualizacion:
  componente: SpectrumViz
  parametros:
    modo: filtros
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Un ecualizador de audio sube los graves y baja los agudos: actúa sobre las frecuencias de la señal. Un **filtro lineal** aplicado a una serie hace lo mismo. Un promedio móvil, por ejemplo, borra las oscilaciones rápidas, que se cancelan dentro de la ventana, y deja pasar las lentas: es un filtro **pasa bajas**. La diferencia entre la serie y su promedio móvil conserva solo lo rápido: es un **pasa altas**. Y combinando ambos se obtiene un **pasa banda**, que retiene un rango intermedio, como los ciclos económicos de entre 6 y 32 trimestres.

Cada filtro tiene una respuesta en frecuencia: un número complejo para cada frecuencia, cuya magnitud dice cuánto se amplifica o atenúa esa frecuencia y cuyo ángulo dice cuánto se retrasa. El espectro de la serie filtrada es el espectro original multiplicado por el cuadrado de esa magnitud.

## Definición

:::definicion[Filtro lineal invariante]
Un filtro con coeficientes $a_j$ produce $y_t = \sum_j a_j x_{t-j}$. Su **respuesta en frecuencia** es

$$
A(\omega) = \sum_j a_j\,e^{-2\pi i\omega j},
$$

y para un proceso estacionario $f_y(\omega) = |A(\omega)|^2 f_x(\omega)$. Un filtro es:
- **pasa bajas** si $|A(\omega)| \approx 1$ para $|\omega| < \omega_c$ y $\approx 0$ por encima;
- **pasa altas** si ocurre lo contrario;
- **pasa banda** si $|A(\omega)| \approx 1$ solo para $\omega_1 < |\omega| < \omega_2$.

Un filtro con coeficientes simétricos ($a_j = a_{-j}$) no desplaza la fase.
:::

:::nota[Qué significa cada símbolo]
- $a_j$: coeficientes del filtro; $x_t$: serie de entrada; $y_t$: salida.
- $A(\omega)$: respuesta en frecuencia; $|A(\omega)|^2$: ganancia de potencia.
- $\omega_c$: frecuencia de corte; $\omega_1$, $\omega_2$: límites de la banda.
:::

## Cómo usar la visualización

Se compone una señal con tendencia, un ciclo de 20 periodos y ruido rápido. El selector elige un filtro ideal pasa bajas, pasa altas o pasa banda, con sus frecuencias de corte, o un promedio móvil centrado con el número de términos del control. Primero se ve la respuesta en frecuencia $A(\omega)$ y después la serie filtrada sobre la original. Las lecturas dan la ganancia en la frecuencia 0, en la del ciclo, en 1/3 y en 1/2.

Experimentos sugeridos: con un pasa bajas de corte 0.03, recuperar la tendencia; con un pasa banda entre 0.03 y 0.07, aislar el ciclo; comparar un promedio móvil de 5 términos, que deja pasar parte del ruido, con el pasa bajas.

## Ejemplo

Promedio móvil de tres términos: $a_{-1} = a_0 = a_1 = 1/3$.

1. $A(\omega) = \tfrac{1}{3}(1 + 2\cos 2\pi\omega)$.
2. En $\omega = 0$: $A = 1$; la tendencia pasa completa.
3. En $\omega = 1/3$: $A = \tfrac{1}{3}(1 - 1) = 0$; un ciclo de 3 periodos se elimina por completo.
4. En $\omega = 1/2$: $A = -1/3$; la alternancia se atenúa a un tercio y cambia de signo.

:::figura[El promedio móvil de tres términos del ejemplo: ganancia 1 en la frecuencia 0, 0 en 1/3 y -1/3 en 1/2.]{componente="SpectrumViz"}
```yaml
modo: filtros
tipo: promedio-movil
terminos: 3
```
:::

## Propiedades

- **Composición.** Aplicar dos filtros multiplica sus respuestas.
- **Diferencia** $1 - B$: pasa altas con $|A(\omega)|^2 = 2 - 2\cos 2\pi\omega$.
- **Efecto Slutsky-Yule.** Filtrar ruido blanco puede producir ciclos aparentes.

:::figura[Un pasa banda entre 0.03 y 0.07 deja solo el ciclo de 20 periodos, cuya frecuencia es 0.05.]{componente="SpectrumViz"}
```yaml
modo: filtros
tipo: pasa-banda
bajo: 0.03
alto: 0.07
```
:::

## Errores comunes

- **Creer que el filtrado no introduce estructura.** Un promedio móvil de ruido blanco tiene autocorrelación.
- **Usar filtros asimétricos sin considerar el desfase.** Las fechas de los ciclos se desplazan.
- **Ignorar los extremos.** Los filtros centrados pierden datos al inicio y al final.

## Conexiones

Moldean la [[densidad-espectral-de-potencia]]; el [[promedio-movil-simple]] y el [[filtro-de-hodrick-prescott]] son pasa bajas, y filtrar antes de muestrear evita el [[aliasing-y-frecuencia-de-nyquist|aliasing]].

## Formulario

:::formula[Respuesta en frecuencia]
$$
A(\omega) = \sum_j a_j e^{-2\pi i\omega j}
$$

- $a_j$: coeficientes del filtro.
:::

:::formula[Espectro filtrado]
$$
f_y(\omega) = |A(\omega)|^2 f_x(\omega)
$$

- $f_x$, $f_y$: espectros de entrada y salida.
:::

:::formula[Promedio móvil de tres términos]
$$
A(\omega) = \tfrac{1}{3}(1 + 2\cos 2\pi\omega)
$$

- Anula la frecuencia $1/3$.
:::
